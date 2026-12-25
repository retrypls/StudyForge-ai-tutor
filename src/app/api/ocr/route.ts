import { NextResponse } from "next/server";
import { requireUser } from "@/lib/session";
import { extractTextFromImage, isOcrAvailable } from "@/lib/ai/ocr";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  if (!isOcrAvailable()) {
    return NextResponse.json(
      { error: "OCR is not available on this server right now." },
      { status: 503 },
    );
  }

  const form = await request.formData();
  const file = form.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: "Choose an image to read." },
      { status: 400 },
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await extractTextFromImage(buffer);
    return NextResponse.json({
      text: result.text,
      confidence: result.confidence,
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "We could not read that image. Try a clearer or larger picture, or paste the text instead.",
      },
      { status: 400 },
    );
  }
}
