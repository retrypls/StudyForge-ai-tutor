import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { material } from "@/lib/db/app-schema";
import { requireUser } from "@/lib/session";
import { extractText } from "@/lib/ai/extract";

export const runtime = "nodejs";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const rows = await db
    .select({
      id: material.id,
      title: material.title,
      sourceType: material.sourceType,
      subject: material.subject,
      length: sql<number>`length(${material.text})`,
      createdAt: material.createdAt,
    })
    .from(material)
    .where(eq(material.userId, user.id))
    .orderBy(desc(material.createdAt));

  return NextResponse.json({ materials: rows });
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const form = await request.formData();
  const title = String(form.get("title") ?? "").trim();
  const subject = String(form.get("subject") ?? "General").trim() || "General";
  const file = form.get("file");
  const requestedSourceType = String(form.get("sourceType") ?? "").trim();

  let text = String(form.get("text") ?? "").trim();
  let sourceType = requestedSourceType || "text";
  let warning: string | undefined;

  if (file instanceof File && file.size > 0) {
    const buffer = Buffer.from(await file.arrayBuffer());
    try {
      const result = await extractText(buffer, file.name, file.type);
      text = result.text.trim();
      sourceType = result.sourceType;
      warning = result.warning;
    } catch (error) {
      console.error("material extraction failed", error);
      return NextResponse.json(
        {
          error:
            "We could not read that file. Try a PDF, DOCX, PPTX or text file, or paste the text below.",
        },
        { status: 400 },
      );
    }
  }

  if (text.length < 80) {
    return NextResponse.json(
      {
        error:
          "We need at least a short paragraph of material to build a worksheet from.",
        warning:
          warning ??
          "Paste the text of your chapter, notes or document so we can build questions from it.",
      },
      { status: 400 },
    );
  }

  const [row] = await db
    .insert(material)
    .values({
      userId: user.id,
      title: title || "Untitled material",
      subject,
      sourceType,
      text,
    })
    .returning();

  return NextResponse.json({ material: row, warning });
}
