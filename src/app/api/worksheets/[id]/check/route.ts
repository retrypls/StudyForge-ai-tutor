import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { question, worksheet } from "@/lib/db/app-schema";
import { requireUser } from "@/lib/session";
import { gradeAnswer } from "@/lib/ai/grade";
import { buildAiGradeItem, gradeShortAnswersWithAi } from "@/lib/ai/grade-ai";
import type { GeneratedQuestion } from "@/lib/ai/generate";
import { isUuid } from "@/lib/utils";

export const runtime = "nodejs";

const checkSchema = z.object({
  questionId: z.string().uuid(),
  answer: z.union([z.string(), z.record(z.string(), z.string())]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Worksheet not found" }, { status: 404 });
  }
  const parsed = checkSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid answer" }, { status: 400 });
  }

  const [row] = await db
    .select()
    .from(worksheet)
    .where(eq(worksheet.id, id))
    .limit(1);

  if (!row || row.userId !== user.id) {
    return NextResponse.json({ error: "Worksheet not found" }, { status: 404 });
  }

  if (row.mode !== "practice") {
    return NextResponse.json(
      { error: "Hints are only available in practice mode." },
      { status: 400 },
    );
  }

  const [item] = await db
    .select()
    .from(question)
    .where(eq(question.id, parsed.data.questionId))
    .limit(1);

  if (!item || item.worksheetId !== id) {
    return NextResponse.json({ error: "Question not found" }, { status: 404 });
  }

  const generated = {
    type: item.type,
    prompt: item.prompt,
    options: item.options,
    answer: item.answer,
    explanation: item.explanation ?? "",
    hint: item.hint ?? "",
  } as GeneratedQuestion;

  let correct = gradeAnswer(generated, parsed.data.answer);

  if (
    !correct &&
    item.type === "short_answer" &&
    typeof parsed.data.answer === "string"
  ) {
    const aiItem = buildAiGradeItem(
      {
        id: item.id,
        type: item.type,
        prompt: item.prompt,
        answer: item.answer,
        explanation: item.explanation,
      },
      parsed.data.answer,
    );
    if (aiItem) {
      const verdicts = await gradeShortAnswersWithAi([aiItem]);
      correct = verdicts[item.id] ?? false;
    }
  }

  return NextResponse.json({
    correct,
    hint: correct ? null : item.hint,
    explanation: correct ? null : item.explanation,
  });
}
