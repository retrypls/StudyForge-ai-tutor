import { existsSync } from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";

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
  return "text";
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
    const texts = [...xml.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map((m) =>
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
    return {
      text: "",
      sourceType,
      warning:
        "Images are not read automatically. Paste or type the text from the image below and we will build the worksheet from it.",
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
