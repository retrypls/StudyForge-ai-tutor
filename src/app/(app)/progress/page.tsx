import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { attempt, worksheet } from "@/lib/db/app-schema";
import { getSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ScoreBadge } from "@/components/score-badge";
import { ScoreChart } from "@/components/score-chart";
import {
  DeleteAllProgressButton,
  DeleteAttemptButton,
} from "@/components/delete-progress-buttons";

export default async function ProgressPage() {
  const session = await getSession();
  if (!session?.user) redirect("/auth/sign-in?redirectTo=/progress");

  const attempts = await db
    .select({
      id: attempt.id,
      score: attempt.score,
      total: attempt.total,
      correct: attempt.correct,
      mode: attempt.mode,
      durationSeconds: attempt.durationSeconds,
      createdAt: attempt.createdAt,
      title: worksheet.title,
      subject: worksheet.subject,
      difficulty: worksheet.difficulty,
    })
    .from(attempt)
    .innerJoin(worksheet, eq(attempt.worksheetId, worksheet.id))
    .where(eq(attempt.userId, session.user.id))
    .orderBy(desc(attempt.createdAt));

  const chartData = [...attempts.slice(0, 20)]
    .reverse()
    .map((row) => ({
      label: row.title.length > 14 ? `${row.title.slice(0, 14)}…` : row.title,
      percentage: row.total ? Math.round((row.score / row.total) * 100) : 0,
    }));

  const best = attempts.reduce(
    (value, row) => Math.max(value, row.total ? (row.score / row.total) * 100 : 0),
    0,
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold sm:text-3xl">Progress</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Every worksheet you submit is recorded here with your score. You can
            delete any attempt you no longer want.
          </p>
        </div>
        {attempts.length > 0 ? <DeleteAllProgressButton /> : null}
      </div>

      {attempts.length === 0 ? (
        <div className="rounded-xl border border-dashed p-6 text-center sm:p-10">
          <p className="font-medium">Nothing here yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Finish a worksheet and your scores will build up here.
          </p>
          <Button asChild className="mt-4">
            <Link href="/worksheets/new">Build a worksheet</Link>
          </Button>
        </div>
      ) : (
        <>
          <Card>
            <CardContent className="space-y-2">
              <p className="text-sm font-medium">Score over your last attempts</p>
              <ScoreChart data={chartData} />
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="space-y-1">
                <p className="text-sm text-muted-foreground">Attempts</p>
                <p className="font-display text-3xl font-semibold">
                  {attempts.length}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="space-y-1">
                <p className="text-sm text-muted-foreground">Best score</p>
                <p className="font-display text-3xl font-semibold">
                  {Math.round(best)}%
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="space-y-1">
                <p className="text-sm text-muted-foreground">Questions answered</p>
                <p className="font-display text-3xl font-semibold">
                  {Math.round(
                    attempts.reduce((sum, row) => sum + row.total / 3, 0),
                  )}
                </p>
              </CardContent>
            </Card>
          </div>

          <ul className="divide-y rounded-xl border">
            {attempts.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{row.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.subject} · {row.difficulty} · {row.mode} ·{" "}
                    {row.createdAt.toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <ScoreBadge score={row.score} total={row.total} />
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/results/${row.id}`}>Review</Link>
                  </Button>
                  <DeleteAttemptButton attemptId={row.id} title={row.title} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
