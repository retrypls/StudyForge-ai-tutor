import { createWorker } from "tesseract.js";
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";

const require = createRequire(import.meta.url);

const LANG_DIR = path.join(process.cwd(), "public", "tessdata");

let workerPromise: Promise<unknown> | null = null;
let recognizeQueue: Promise<void> = Promise.resolve();

async function getWorker() {
  if (!workerPromise) {
    workerPromise = createWorker("eng", 1, {
      corePath: require.resolve("tesseract.js-core"),
      langPath: LANG_DIR,
      cachePath: LANG_DIR,
      gzip: true,
      logger: () => {},
    }).catch((error: unknown) => {
      workerPromise = null;
      throw error;
    });
  }
  return workerPromise;
}

export function isOcrAvailable(): boolean {
  return fs.existsSync(path.join(LANG_DIR, "eng.traineddata.gz"));
}

export interface OcrResult {
  text: string;
  confidence: number;
}

export async function extractTextFromImage(
  buffer: Buffer,
): Promise<OcrResult> {
  const worker = (await getWorker()) as {
    recognize: (image: Buffer) => Promise<{ data: { text?: string; confidence?: number } }>;
  };

  let release: () => void = () => {};
  const previous = recognizeQueue;
  recognizeQueue = new Promise<void>((resolve) => {
    release = resolve;
  });
  await previous;

  try {
    const { data } = await worker.recognize(buffer);
    return {
      text: (data.text ?? "")
        .replace(/\r\n/g, "\n")
        .replace(/[ \t]+\n/g, "\n")
        .trim(),
      confidence: Math.round(data.confidence ?? 0),
    };
  } finally {
    release();
  }
}
