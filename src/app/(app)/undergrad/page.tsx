import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { attempt, profile, worksheet } from "@/lib/db/app-schema";
import { getSession } from "@/lib/session";
import {
  COUNTRIES,
  UNIVERSITIES,
  suggestUniversities,
} from "@/lib/ai/universities";
import { EXAMS } from "@/lib/ai/exams";
import { UniversityExplorer } from "@/components/university-explorer";
import { ExamPlanner } from "@/components/exam-planner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default async function UndergradPage() {
  const session = await getSession();
  if (!session?.user) redirect("/auth/sign-in?redirectTo=/undergrad");
  const userId = session.user.id;
  const [studentProfile] = await db
    .select()
    .from(profile)
    .where(eq(profile.userId, userId))
    .limit(1);

  const attempts = await db
    .select({
      score: attempt.score,
      total: attempt.total,
      subject: worksheet.subject,
    })
    .from(attempt)
    .innerJoin(worksheet, eq(attempt.worksheetId, worksheet.id))
    .where(eq(attempt.userId, userId))
    .orderBy(desc(attempt.createdAt))
    .limit(50);

  const totalScore = attempts.reduce((sum, row) => sum + row.score, 0);
  const totalMarks = attempts.reduce((sum, row) => sum + row.total, 0);
  const averageScore = totalMarks
    ? Math.round((totalScore / totalMarks) * 100)
    : null;
  const recentSubjects = [
    ...new Set(
      attempts
        .map((row) => row.subject)
        .filter((subject) => subject && subject !== "General"),
    ),
  ].slice(0, 4);

  const guidance =
    averageScore !== null
      ? suggestUniversities(averageScore, recentSubjects)
      : null;

  const grade = studentProfile ? Number(studentProfile.grade) : 12;
  const isSenior = grade >= 11;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">
          University and exam guidance
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isSenior
            ? "Compare universities across ten countries and build a plan for the exam you need."
            : "This section is meant for grades 11 and 12. Set your grade on the dashboard to see it tailored to you."}
        </p>
      </div>

      <Tabs defaultValue="universities">
        <TabsList>
          <TabsTrigger value="universities">Universities</TabsTrigger>
          <TabsTrigger value="exams">Exam planner</TabsTrigger>
        </TabsList>

        <TabsContent value="universities" className="mt-4">
          <UniversityExplorer
            universities={UNIVERSITIES}
            countries={COUNTRIES}
            guidance={guidance}
          />
        </TabsContent>

        <TabsContent value="exams" className="mt-4 space-y-4">
          <ul className="grid gap-3 sm:grid-cols-2">
            {EXAMS.map((exam) => (
              <li key={exam.id}>
                <div className="h-full rounded-xl border p-4">
                  <p className="font-medium">{exam.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {exam.organisation}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {exam.targetBand}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <ExamPlanner />
        </TabsContent>
      </Tabs>
    </div>
  );
}
