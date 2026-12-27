import { NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { attempt, question, worksheet } from "@/lib/db/app-schema";
import { requireUser } from "@/lib/session";
import { buildReview, gradeAnswer } from "@/lib/ai/grade";
import { buildAiGradeItem, gradeShortAnswersWithAi } from "@/lib/ai/grade-ai";
import type { GeneratedQuestion } from "@/lib/ai/generate";

export const runtime = "nodejs";

const submitSchema = z.object({
  worksheetId: z.string().uuid(),
  durationSeconds: z.coerce.number().int().min(0).max(60 * 60 * 6).optional(),
  answers: z.record(z.string(), z.union([z.string(), z.record(z.string(), z.string())])),
  hintsUsed: z.record(z.string(), z.coerce.number().int().min(0).max(10)).optional(),
});

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const rows = await db
    .select({
      id: attempt.id,
      worksheetId: attempt.worksheetId,
      title: worksheet.title,
      subject: worksheet.subject,
      difficulty: worksheet.difficulty,
      mode: attempt.mode,
      score: attempt.score,
      total: attempt.total,
      correct: attempt.correct,
      durationSeconds: attempt.durationSeconds,
      createdAt: attempt.createdAt,
    })
    .from(attempt)
    .innerJoin(worksheet, eq(attempt.worksheetId, worksheet.id))
    .where(eq(attempt.userId, user.id))
    .orderBy(desc(attempt.createdAt))
    .limit(50);

  return NextResponse.json({ attempts: rows });
}

export async function DELETE() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  await db.delete(attempt).where(eq(attempt.userId, user.id));

  return NextResponse.json({ ok: true });
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const parsed = submitSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "We could not read your answers. Try submitting again." },
      { status: 400 },
    );
  }

  const { worksheetId, durationSeconds, answers, hintsUsed } = parsed.data;

  const [row] = await db
    .select()
    .from(worksheet)
    .where(eq(worksheet.id, worksheetId))
    .limit(1);

  if (!row || row.userId !== user.id) {
    return NextResponse.json({ error: "Worksheet not found" }, { status: 404 });
  }

  const questions = await db
    .select()
    .from(question)
    .where(eq(question.worksheetId, worksheetId))
    .orderBy(asc(question.position));

  if (questions.length === 0) {
    return NextResponse.json({ error: "This worksheet has no questions" }, { status: 400 });
  }

  const prepared = questions.map((item) => {
    const generated = {
      type: item.type,
      prompt: item.prompt,
      options: item.options,
      answer: item.answer,
      explanation: item.explanation ?? "",
      hint: item.hint ?? "",
    } as GeneratedQuestion;

    const given = answers[item.id];
    const correct = gradeAnswer(generated, given);

    return { item, generated, given, correct };
  });

  const aiCandidates = prepared
    .filter(
      (entry) => !entry.correct && typeof entry.given === "string",
    )
    .map((entry) =>
      buildAiGradeItem(
        {
          id: entry.item.id,
          type: entry.item.type,
          prompt: entry.item.prompt,
          answer: entry.item.answer,
          explanation: entry.item.explanation,
        },
        entry.given as string,
      ),
    )
    .filter((entry) => entry !== null);

  const aiVerdicts = await gradeShortAnswersWithAi(aiCandidates);

  const graded = prepared.map(({ item, given, correct }) => {
    const finalCorrect = correct || (aiVerdicts[item.id] ?? false);
    const submittedHints =
      row.mode === "practice" ? Math.min(hintsUsed?.[item.id] ?? 0, 2) : 0;
    const hintsForQuestion =
      row.mode === "practice" &&
      !finalCorrect &&
      submittedHints === 0 &&
      item.hint?.trim()
        ? 1
        : submittedHints;
    const maxMarks = 3;
    const marks = !finalCorrect
      ? 0
      : hintsForQuestion === 0
        ? 3
        : hintsForQuestion === 1
          ? 2
          : 1;

    return {
      questionId: item.id,
      position: item.position,
      type: item.type,
      prompt: item.prompt,
      options: item.options,
      correct: finalCorrect,
      given: typeof given === "string" ? given : given ?? null,
      expected: item.answer,
      explanation: item.explanation ?? "",
      hint: item.hint ?? "",
      marks,
      maxMarks,
      hintsUsed: hintsForQuestion,
      mode: row.mode,
    };
  });

  const review = buildReview(
    questions.map((item) => ({ questionId: item.id, type: item.type })),
    graded,
  );

  const [created] = await db
    .insert(attempt)
    .values({
      userId: user.id,
      worksheetId,
      mode: row.mode,
      score: review.score,
      total: review.total,
      correct: review.correct,
      durationSeconds: durationSeconds ?? 0,
      answers: graded,
    })
    .returning();

  return NextResponse.json({ attempt: created, review, graded });
}
