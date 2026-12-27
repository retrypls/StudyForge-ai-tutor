import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { CheckCircle2, Lightbulb, XCircle } from "lucide-react";
import { db } from "@/lib/db";
import { attempt, worksheet } from "@/lib/db/app-schema";
import { getSession } from "@/lib/session";
import { isUuid } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

type GradedAnswer = {
  questionId: string;
  position: number;
  type: string;
  prompt: string;
  options: string[];
  correct: boolean;
  given: string | Record<string, string> | null;
  expected: Record<string, unknown>;
  explanation: string;
  hint: string;
  mode: string;
  marks?: number;
  maxMarks?: number;
  hintsUsed?: number;
};

function expectedText(expected: Record<string, unknown>): string {
  if (expected.pairs) {
    return Object.entries(expected.pairs as Record<string, string>)
      .map(([left, right]) => `${left} → ${right}`)
      .join("; ");
  }
  return String(expected.value ?? "");
}

function givenText(given: GradedAnswer["given"]): string {
  if (!given) return "Not answered";
  if (typeof given === "string") return given || "Not answered";
  return Object.entries(given)
    .map(([left, right]) => `${left} → ${right}`)
    .join("; ");
}

export default async function ResultsPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const session = await getSession();
  if (!session?.user) redirect("/auth/sign-in?redirectTo=/progress");
  const { attemptId } = await params;
  if (!isUuid(attemptId)) notFound();

  const [row] = await db
    .select({
      attempt: attempt,
      title: worksheet.title,
      subject: worksheet.subject,
      difficulty: worksheet.difficulty,
    })
    .from(attempt)
    .innerJoin(worksheet, eq(attempt.worksheetId, worksheet.id))
    .where(eq(attempt.id, attemptId))
    .limit(1);

  if (!row || row.attempt.userId !== session.user.id) {
    notFound();
  }

  const graded = row.attempt.answers as unknown as GradedAnswer[];
  const percentage = row.attempt.total
    ? Math.round((row.attempt.score / row.attempt.total) * 100)
    : 0;

  const byType = new Map<string, { correct: number; total: number }>();
  for (const item of graded) {
    const entry = byType.get(item.type) ?? { correct: 0, total: 0 };
    entry.total += 1;
    if (item.correct) entry.correct += 1;
    byType.set(item.type, entry);
  }

  const weakest = [...byType.entries()].sort((a, b) => {
    const ra = a[1].correct / a[1].total;
    const rb = b[1].correct / b[1].total;
    return ra - rb;
  })[0];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold">{row.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {row.subject} · {row.difficulty} ·{" "}
          {row.attempt.mode === "practice" ? "practice" : "test"} ·{" "}
          {row.attempt.durationSeconds < 60
            ? "under 1 min"
            : `${Math.round(row.attempt.durationSeconds / 60)} min`}
        </p>
      </div>

      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Your score</p>
              <p className="font-display text-4xl font-semibold tabular-nums">
                {percentage}%
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {row.attempt.correct} of {graded.length} questions correct ·{" "}
                {row.attempt.score}/{row.attempt.total} marks
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href="/tutor">Ask the tutor about this</Link>
            </Button>
          </div>

          <Progress value={percentage} />

          <ul className="grid gap-2 sm:grid-cols-2">
            {[...byType.entries()].map(([type, entry]) => (
              <li
                key={type}
                className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
              >
                <span className="capitalize">{type.replace("_", " ")}</span>
                <span className="tabular-nums text-muted-foreground">
                  {entry.correct}/{entry.total}
                </span>
              </li>
            ))}
          </ul>

          {weakest && weakest[1].correct / weakest[1].total < 0.8 ? (
            <p className="rounded-lg bg-muted p-3 text-sm">
              Your weakest area is{" "}
              <span className="font-medium capitalize">
                {weakest[0].replace("_", " ")}
              </span>
              . Practise the same material at an easier level, then use the tutor
              for a worked example.
            </p>
          ) : (
            <p className="rounded-lg bg-muted p-3 text-sm">
              Strong work across the board. Move to a harder level or test mode
              to check your speed.
            </p>
          )}
        </CardContent>
      </Card>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold">Answer key</h2>

        <ol className="space-y-3">
          {graded.map((item, index) => (
            <li key={item.questionId}>
              <Card>
                <CardContent className="space-y-3">
                  <div className="flex items-start gap-2">
                    {item.correct ? (
                      <CheckCircle2
                        className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircle
                        className="mt-0.5 size-4 shrink-0 text-destructive"
                        aria-hidden="true"
                      />
                    )}
                    <p className="whitespace-pre-line font-medium">
                      {index + 1}. {item.prompt}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pl-6 text-xs">
                    <span className="rounded-full border px-2 py-0.5 tabular-nums">
                      {item.marks ?? (item.correct ? (item.maxMarks ?? 3) : 0)}/
                      {item.maxMarks ?? 3} marks
                    </span>
                    {item.hintsUsed ? (
                      <span className="text-muted-foreground">
                        {item.hintsUsed} hint
                        {item.hintsUsed === 1 ? "" : "s"} used
                      </span>
                    ) : null}
                  </div>

                  <dl className="grid gap-2 pl-6 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-medium text-muted-foreground">
                        Your answer
                      </dt>
                      <dd>{givenText(item.given)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-muted-foreground">
                        Correct answer
                      </dt>
                      <dd>{expectedText(item.expected)}</dd>
                    </div>
                  </dl>

                  {!item.correct && item.hint ? (
                    <p className="ml-6 flex items-start gap-2 rounded-lg bg-muted p-3 text-sm">
                      <Lightbulb
                        className="mt-0.5 size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>
                        <span className="font-medium">Hint: </span>
                        {item.hint}
                      </span>
                    </p>
                  ) : null}

                  {item.explanation ? (
                    <p className="ml-6 text-sm text-muted-foreground">
                      {item.explanation}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/worksheets/new">Build another worksheet</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/progress">See all your scores</Link>
        </Button>
      </div>
    </div>
  );
}
