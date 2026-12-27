import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ArrowRight, BookOpen, PlusCircle, Target } from "lucide-react";
import { db } from "@/lib/db";
import { attempt, material, profile, worksheet } from "@/lib/db/app-schema";
import { getSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ProfileSetup } from "@/components/profile-setup";
import { ScoreBadge } from "@/components/score-badge";
import { DeleteWorksheetButton } from "@/components/delete-worksheet-button";
import { DataPrivacyPanel } from "@/components/data-privacy-panel";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session?.user) redirect("/auth/sign-in?redirectTo=/dashboard");
  const userId = session.user.id;

  const [studentProfile] = await db
    .select()
    .from(profile)
    .where(eq(profile.userId, userId))
    .limit(1);

  const attempts = await db
    .select({
      id: attempt.id,
      score: attempt.score,
      total: attempt.total,
      correct: attempt.correct,
      createdAt: attempt.createdAt,
      title: worksheet.title,
      subject: worksheet.subject,
      difficulty: worksheet.difficulty,
    })
    .from(attempt)
    .innerJoin(worksheet, eq(attempt.worksheetId, worksheet.id))
    .where(eq(attempt.userId, userId))
    .orderBy(desc(attempt.createdAt))
    .limit(6);

  const worksheets = await db
    .select({
      id: worksheet.id,
      title: worksheet.title,
      difficulty: worksheet.difficulty,
      mode: worksheet.mode,
      createdAt: worksheet.createdAt,
      materialTitle: material.title,
    })
    .from(worksheet)
    .leftJoin(material, eq(worksheet.materialId, material.id))
    .where(eq(worksheet.userId, userId))
    .orderBy(desc(worksheet.createdAt))
    .limit(6);

  const allAttempts = await db
    .select({ score: attempt.score, total: attempt.total })
    .from(attempt)
    .where(eq(attempt.userId, userId));

  const totalQuestions = Math.round(
    allAttempts.reduce((sum, row) => sum + row.total / 3, 0),
  );
  const averageScore = allAttempts.length
    ? Math.round(
        (allAttempts.reduce(
          (sum, row) => sum + (row.total ? row.score / row.total : 0),
          0,
        ) /
          allAttempts.length) *
          100,
      )
    : 0;

  const firstName = (session.user.name || "there").split(" ")[0];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">
          Hello {firstName}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {studentProfile
            ? `Grade ${studentProfile.grade}, ${studentProfile.board}. Pick up where you left off.`
            : "Set your grade and board so the tutor and worksheets match your syllabus."}
        </p>
      </div>

      <div id="profile" className="scroll-mt-24">
        <ProfileSetup
          initialGrade={studentProfile?.grade}
          initialBoard={studentProfile?.board}
          hasProfile={Boolean(studentProfile)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="space-y-1">
            <p className="text-sm text-muted-foreground">
              Worksheets completed
            </p>
            <p className="font-display text-3xl font-semibold">
              {allAttempts.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1">
            <p className="text-sm text-muted-foreground">Average score</p>
            <p className="font-display text-3xl font-semibold">
              {averageScore}%
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1">
            <p className="text-sm text-muted-foreground">Questions answered</p>
            <p className="font-display text-3xl font-semibold">
              {totalQuestions}
            </p>
          </CardContent>
        </Card>
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold">Recent worksheets</h2>
          <Button asChild size="sm">
            <Link href="/worksheets/new">
              <PlusCircle className="mr-2 size-4" aria-hidden="true" />
              New worksheet
            </Link>
          </Button>
        </div>

        {worksheets.length === 0 ? (
          <div className="rounded-xl border border-dashed p-6 text-center sm:p-10">
            <BookOpen
              className="mx-auto size-6 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="mt-3 font-medium">No worksheets yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Add your material and we will build a worksheet from it in one
              minute.
            </p>
            <Button asChild className="mt-4">
              <Link href="/worksheets/new">Build your first worksheet</Link>
            </Button>
          </div>
        ) : (
          <ul className="divide-y rounded-xl border">
            {worksheets.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{row.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.materialTitle ?? "Pasted text"} · {row.difficulty} ·{" "}
                    {row.mode}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/worksheets/${row.id}`}>
                      Open
                      <ArrowRight className="ml-2 size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <DeleteWorksheetButton
                    worksheetId={row.id}
                    title={row.title}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold">Recent attempts</h2>
          <Link
            href="/progress"
            className="text-sm font-medium underline underline-offset-4"
          >
            See all
          </Link>
        </div>

        {attempts.length === 0 ? (
          <div className="rounded-xl border border-dashed p-6 text-center sm:p-10">
            <Target
              className="mx-auto size-6 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="mt-3 font-medium">No attempts yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Your scores and review will appear here once you finish a
              worksheet.
            </p>
          </div>
        ) : (
          <ul className="divide-y rounded-xl border">
            {attempts.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{row.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.subject} · {row.difficulty}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <ScoreBadge score={row.score} total={row.total} />
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/results/${row.id}`}>Review</Link>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div id="data" className="scroll-mt-24">
        <DataPrivacyPanel />
      </div>
    </div>
  );
}
