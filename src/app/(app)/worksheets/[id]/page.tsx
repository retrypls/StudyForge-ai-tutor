import { notFound, redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { question, worksheet } from "@/lib/db/app-schema";
import { getSession } from "@/lib/session";
import { WorksheetRunner } from "@/components/worksheet-runner";
import { buildPracticeHints } from "@/lib/practice-hints";
import { isUuid } from "@/lib/utils";

export default async function WorksheetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session?.user) redirect("/auth/sign-in?redirectTo=/dashboard");
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [row] = await db
    .select()
    .from(worksheet)
    .where(eq(worksheet.id, id))
    .limit(1);

  if (!row || row.userId !== session.user.id) {
    notFound();
  }

  const items = await db
    .select()
    .from(question)
    .where(eq(question.worksheetId, id))
    .orderBy(asc(question.position));

  const isPractice = row.mode === "practice";

  const questions = items.map((item) => {
    const answer = item.answer as Record<string, unknown>;
    const isMatch = item.type === "match";
    const pairs = (answer.pairs ?? {}) as Record<string, string>;
    const storedRightOptions = Array.isArray(answer.rightOptions)
      ? (answer.rightOptions as unknown[]).filter(
          (option): option is string => typeof option === "string",
        )
      : [];
    const rightOptions =
      storedRightOptions.length > 0
        ? storedRightOptions
        : Object.values(pairs).filter(
            (value): value is string => typeof value === "string",
          );

    return {
      id: item.id,
      position: item.position,
      type: item.type,
      prompt: item.prompt,
      options: isMatch ? rightOptions : item.options,
      leftOptions: isMatch ? Object.keys(pairs) : [],
      hints: isPractice
        ? buildPracticeHints({
            type: item.type,
            answer: item.answer,
            hint: item.hint,
          })
        : [],
    };
  });

  return (
    <WorksheetRunner
      worksheet={{
        id: row.id,
        title: row.title,
        subject: row.subject,
        difficulty: row.difficulty,
        mode: row.mode as "test" | "practice",
      }}
      questions={questions}
    />
  );
}
