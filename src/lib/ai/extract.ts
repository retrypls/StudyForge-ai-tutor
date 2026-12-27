import { existsSync } from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import { extractTextFromImage, isOcrAvailable } from "./ocr";

export type SourceType = "pdf" | "docx" | "pptx" | "text" | "image";

export interface ExtractResult {
  text: string;
  sourceType: SourceType;
  warning?: string;
}

export function detectSourceType(filename: string, mimeType?: string): SourceType {
  const name = filename.toLowerCase();
  if (mimeType?.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp)$/.test(name))
    return "image";
  if (name.endsWith(".pdf") || mimeType === "application/pdf") return "pdf";
  if (
    name.endsWith(".docx") ||
    mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  )
    return "docx";
  if (
    name.endsWith(".pptx") ||
    mimeType ===
      "application/vnd.openxmlformats-officedocument.presentationml.presentation"
  )
    return "pptx";
  if (
    /\.(txt|text|md|markdown|csv|tsv|json|rtf|log)$/.test(name) ||
    mimeType?.startsWith("text/")
  )
    return "text";
  throw new Error(`Unsupported file type: ${filename || mimeType || "unknown"}`);
}

let workerReady = false;

function ensurePdfWorker() {
  if (workerReady) return;
  workerReady = true;
  try {
    const workerPath = path.join(
      process.cwd(),
      "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs",
    );
    if (existsSync(workerPath)) {
      PDFParse.setWorker(workerPath);
    }
  } catch {
    // The bundled worker is used when the file is not available.
  }
}

async function extractPdf(buffer: Buffer): Promise<string> {
  ensurePdfWorker();
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText();
    return result.text ?? "";
  } finally {
    await parser.destroy();
  }
}

async function extractDocx(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  return result.value ?? "";
}

async function extractPptx(buffer: Buffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const slides = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const parts: string[] = [];
  for (const slide of slides) {
    const xml = await zip.file(slide)?.async("string");
    if (!xml) continue;
    const texts = [...xml.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g)].map((m) =>
      m[1]
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'"),
    );
    const body = texts.join(" ").trim();
    if (body) parts.push(body);
  }
  return parts.join("\n\n");
}

export async function extractText(
  buffer: Buffer,
  filename: string,
  mimeType?: string,
): Promise<ExtractResult> {
  const sourceType = detectSourceType(filename, mimeType);

  if (sourceType === "image") {
    if (!isOcrAvailable()) {
      return {
        text: "",
        sourceType,
        warning:
          "OCR is not available on this server. Paste or type the text from the image below and we will build the worksheet from it.",
      };
    }

    const ocr = await extractTextFromImage(buffer);
    if (ocr.text.length < 40) {
      return {
        text: ocr.text,
        sourceType,
        warning:
          "We could not read much text from that image. A clearer or larger picture will work better, or you can paste the text instead.",
      };
    }

    return {
      text: ocr.text,
      sourceType,
      warning: `Text read from the image with ${ocr.confidence}% confidence. Check it before you build the worksheet.`,
    };
  }

  let text = "";
  if (sourceType === "pdf") text = await extractPdf(buffer);
  else if (sourceType === "docx") text = await extractDocx(buffer);
  else if (sourceType === "pptx") text = await extractPptx(buffer);
  else text = buffer.toString("utf8");

  text = text.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").trim();

  if (text.length < 120) {
    return {
      text,
      sourceType,
      warning:
        "We could only read a small amount of text from this file. Add more material so the worksheet has enough to work with.",
    };
  }

  return { text, sourceType };
}
