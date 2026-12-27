import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { material, question, worksheet } from "@/lib/db/app-schema";
import { requireUser } from "@/lib/session";
import { generateWorksheetWithAI } from "@/lib/ai/generate-ai";
import {
  QUESTION_TYPE_CHOICES,
  QUESTION_TYPE_LABELS,
} from "@/lib/question-types";

export const runtime = "nodejs";

const createSchema = z.object({
  materialId: z.string().uuid(),
  title: z.string().trim().max(160).optional(),
  count: z.coerce.number().int().min(1).max(100),
  difficulty: z.enum(["easy", "medium", "hard"]),
  mode: z.enum(["test", "practice"]),
  questionType: z.enum(QUESTION_TYPE_CHOICES).default("mixed"),
});

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const rows = await db
    .select({
      id: worksheet.id,
      title: worksheet.title,
      subject: worksheet.subject,
      difficulty: worksheet.difficulty,
      mode: worksheet.mode,
      createdAt: worksheet.createdAt,
      materialTitle: material.title,
    })
    .from(worksheet)
    .leftJoin(material, eq(worksheet.materialId, material.id))
    .where(eq(worksheet.userId, user.id))
    .orderBy(desc(worksheet.createdAt));

  return NextResponse.json({ worksheets: rows });
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the number of questions, difficulty, mode and question type." },
      { status: 400 },
    );
  }

  const { materialId, title, count, difficulty, mode, questionType } = parsed.data;

  const [source] = await db
    .select()
    .from(material)
    .where(eq(material.id, materialId))
    .limit(1);

  if (!source || source.userId !== user.id) {
    return NextResponse.json({ error: "Material not found" }, { status: 404 });
  }

  const generated = await generateWorksheetWithAI(source.text, {
    count,
    difficulty,
    subject: source.subject,
    questionType,
  });

  if (generated.length === 0) {
    const typeNote =
      questionType === "mixed"
        ? ""
        : ` ${QUESTION_TYPE_LABELS[questionType]} questions may not suit this material — try Mixed or another question type.`;
    return NextResponse.json(
      {
        error: `We could not build questions from this material. Add more detailed text and try again.${typeNote}`,
      },
      { status: 400 },
    );
  }

  const created = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(worksheet)
      .values({
        userId: user.id,
        materialId: source.id,
        title: title || `${source.title} — ${difficulty} worksheet`,
        subject: source.subject,
        difficulty,
        mode,
      })
      .returning();

    await tx.insert(question).values(
      generated.map((item, index) => ({
        worksheetId: row.id,
        position: index,
        type: item.type,
        prompt: item.prompt,
        options: item.options,
        answer: item.answer,
        explanation: item.explanation,
        hint: item.hint,
      })),
    );

    return row;
  });

  return NextResponse.json({
    worksheet: created,
    questionCount: generated.length,
    requested: count,
  });
}
