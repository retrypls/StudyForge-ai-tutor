import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { material } from "@/lib/db/app-schema";
import { requireUser } from "@/lib/session";
import { extractText } from "@/lib/ai/extract";
import { verifyMaterialSubject } from "@/lib/ai/verify-subject";
import { canonicalSubject } from "@/lib/subjects";

export const runtime = "nodejs";

const MAX_FILES = 10;
const MAX_FILE_BYTES = 15 * 1024 * 1024;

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
      files: material.files,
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

  const contentLength = Number(request.headers.get("content-length") ?? "");
  if (
    Number.isFinite(contentLength) &&
    contentLength > MAX_FILES * MAX_FILE_BYTES + 1024 * 1024
  ) {
    return NextResponse.json(
      { error: "That upload is too large. Add fewer or smaller files." },
      { status: 413 },
    );
  }

  const form = await request.formData().catch(() => null);
  if (!form) {
    return NextResponse.json(
      { error: "We could not read the upload. Try again." },
      { status: 400 },
    );
  }
  const title = String(form.get("title") ?? "").trim().slice(0, 160);
  const subjectInput = String(form.get("subject") ?? "").trim();
  const subject = canonicalSubject(subjectInput);
  if (!subject) {
    return NextResponse.json(
      { error: "Select a subject from the list before adding material." },
      { status: 400 },
    );
  }
  const files = form
    .getAll("file")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
  if (files.length > MAX_FILES) {
    return NextResponse.json(
      { error: `You can add up to ${MAX_FILES} files at a time.` },
      { status: 400 },
    );
  }
  const oversized = files.find((file) => file.size > MAX_FILE_BYTES);
  if (oversized) {
    return NextResponse.json(
      {
        error: `“${oversized.name}” is too large. Each file must be 15 MB or smaller.`,
      },
      { status: 413 },
    );
  }

  let text = String(form.get("text") ?? "").trim();
  let sourceType = "text";
  const warnings: string[] = [];
  const fileNames: string[] = [];
  const extracted: { name: string; text: string }[] = [];

  if (files.length > 0) {
    const parts: string[] = [];
    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer());
      try {
        const result = await extractText(buffer, file.name, file.type);
        const body = result.text.trim();
        if (body) {
          parts.push(
            files.length > 1
              ? `# ${file.name.replace(/\.[^.]+$/, "")}\n\n${body}`
              : body,
          );
          fileNames.push(file.name);
          extracted.push({ name: file.name, text: body });
        }
        if (result.warning) warnings.push(`${file.name}: ${result.warning}`);
        if (file === files[0]) sourceType = result.sourceType;
      } catch (error) {
        console.error("material extraction failed", file.name, error);
        return NextResponse.json(
          {
            error: `We could not read “${file.name}”. Try a PDF, DOCX, PPTX or text file, or paste the text instead.`,
          },
          { status: 400 },
        );
      }
    }
    text = parts.join("\n\n").trim();
    if (files.length > 1) sourceType = "mixed";
  } else if (text) {
    extracted.push({ name: "Pasted notes", text });
  }

  if (text.length < 80) {
    return NextResponse.json(
      {
        error:
          "We need at least a short paragraph of material to build a worksheet from.",
        warning:
          warnings.length > 0
            ? warnings.join(" ")
            : "Paste the text of your chapter, notes or document so we can build questions from it.",
      },
      { status: 400 },
    );
  }

  const subjectChecks = await Promise.all(
    extracted.map(async (item) => ({
      item,
      check: await verifyMaterialSubject(item.text, subject),
    })),
  );

  for (const { item, check } of subjectChecks) {
    if (!check) {
      warnings.push(
        `We could not verify with AI that “${item.name}” is ${subject} material.`,
      );
      continue;
    }
    if (check.matches) continue;
    const detected = canonicalSubject(check.detected);
    const error = detected
      ? `“${item.name}” looks like ${detected} material, not ${subject}. Select ${detected} or upload the right document.`
      : `“${item.name}” does not look like ${subject} material (AI detected: ${check.detected}). Upload material that matches ${subject} or choose a different subject.`;
    return NextResponse.json(
      {
        error,
        declaredSubject: subject,
        detectedSubject: check.detected,
        reason: check.reason,
      },
      { status: 400 },
    );
  }

  const warning = warnings.length > 0 ? warnings.join(" ") : undefined;

  const [row] = await db
    .insert(material)
    .values({
      userId: user.id,
      title: title || "Untitled material",
      subject,
      sourceType,
      text,
      files: fileNames,
    })
    .returning();

  return NextResponse.json({ material: row, warning });
}
