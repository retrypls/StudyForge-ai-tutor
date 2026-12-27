import { NextResponse } from "next/server";
import { asc, and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { question, worksheet } from "@/lib/db/app-schema";
import { requireUser } from "@/lib/session";
import { isUuid } from "@/lib/utils";

export const runtime = "nodejs";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Worksheet not found" }, { status: 404 });
  }

  const deleted = await db
    .delete(worksheet)
    .where(and(eq(worksheet.id, id), eq(worksheet.userId, user.id)))
    .returning({ id: worksheet.id });

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Worksheet not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Worksheet not found" }, { status: 404 });
  }

  const [row] = await db
    .select()
    .from(worksheet)
    .where(eq(worksheet.id, id))
    .limit(1);

  if (!row || row.userId !== user.id) {
    return NextResponse.json({ error: "Worksheet not found" }, { status: 404 });
  }

  const questions = await db
    .select()
    .from(question)
    .where(eq(question.worksheetId, id))
    .orderBy(asc(question.position));

  return NextResponse.json({
    worksheet: {
      id: row.id,
      title: row.title,
      subject: row.subject,
      difficulty: row.difficulty,
      mode: row.mode,
    },
    questions: questions.map((item) => {
      const answer = item.answer as Record<string, unknown>;
      const isMatch = item.type === "match";
      return {
        id: item.id,
        position: item.position,
        type: item.type,
        prompt: item.prompt,
        options: isMatch
          ? ((answer.rightOptions as string[]) ?? [])
          : item.options,
        leftOptions: isMatch
          ? Object.keys((answer.pairs as Record<string, string>) ?? {})
          : [],
        hint: row.mode === "practice" ? item.hint : null,
      };
    }),
  });
}
