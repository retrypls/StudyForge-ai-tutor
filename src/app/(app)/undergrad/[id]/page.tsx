import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileText,
  GraduationCap,
  Languages,
  MapPin,
  Target,
  Wallet,
} from "lucide-react";
import { db } from "@/lib/db";
import { attempt, worksheet } from "@/lib/db/app-schema";
import { getSession } from "@/lib/session";
import {
  getUniversityById,
  universityFit,
  type Selectivity,
} from "@/lib/ai/universities";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { UniversityVerification } from "@/components/university-verification";

const SELECTIVITY_LABEL: Record<Selectivity, string> = {
  high: "Highly selective",
  medium: "Selective",
  broad: "Broad access",
};

export default async function UniversityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const university = getUniversityById(id);
  if (!university) notFound();

  const session = await getSession();
  const attempts = await db
    .select({
      score: attempt.score,
      total: attempt.total,
      subject: worksheet.subject,
    })
    .from(attempt)
    .innerJoin(worksheet, eq(attempt.worksheetId, worksheet.id))
    .where(eq(attempt.userId, session!.user.id))
    .orderBy(desc(attempt.createdAt))
    .limit(50);

  const totalScore = attempts.reduce((sum, row) => sum + row.score, 0);
  const totalMarks = attempts.reduce((sum, row) => sum + row.total, 0);
  const averageScore = totalMarks
    ? Math.round((totalScore / totalMarks) * 100)
    : null;
  const fit = averageScore !== null ? universityFit(university, averageScore) : null;

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/undergrad">
          <ArrowLeft aria-hidden="true" />
          All universities
        </Link>
      </Button>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{university.country}</Badge>
          <Badge variant="outline">{university.type}</Badge>
          <Badge variant="outline">
            {SELECTIVITY_LABEL[university.selectivity]}
          </Badge>
        </div>
        <h1 className="font-display text-3xl font-semibold">
          {university.name}
        </h1>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-4" aria-hidden="true" />
          {university.city}, {university.country}
        </p>
      </div>

      {fit ? (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex items-start gap-3">
            <Target className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="font-medium">
                {fit.label} · based on your {averageScore}% average
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{fit.detail}</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-dashed">
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Target className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <div>
                <p className="font-medium">See how this university fits you</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Complete a worksheet so we can compare it with your score.
                </p>
              </div>
            </div>
            <Button asChild size="sm">
              <Link href="/worksheets/new">Build a worksheet</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <GraduationCap className="size-5 text-primary" aria-hidden="true" />
              Overview
            </h2>
            <p className="text-sm text-muted-foreground">{university.notes}</p>
            <dl className="grid gap-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Type</dt>
                <dd className="text-right font-medium">{university.type}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Selectivity</dt>
                <dd className="text-right font-medium">
                  {SELECTIVITY_LABEL[university.selectivity]}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Location</dt>
                <dd className="text-right font-medium">
                  {university.city}, {university.country}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <BookOpen className="size-5 text-primary" aria-hidden="true" />
              Programmes and fields
            </h2>
            <ul className="flex flex-wrap gap-2">
              {university.fields.map((field) => (
                <li
                  key={field}
                  className="rounded-full border px-3 py-1 text-sm"
                >
                  {field}
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              Check the exact course page for prerequisites, cut-offs and
              specialisations before choosing.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <ClipboardList className="size-5 text-primary" aria-hidden="true" />
              Admissions
            </h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="font-medium">Entrance tests</dt>
                <dd className="text-muted-foreground">
                  {university.entranceTests.length
                    ? university.entranceTests.join(", ")
                    : "Direct application with academic records"}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 font-medium">
                  <Languages className="size-4" aria-hidden="true" />
                  English requirement
                </dt>
                <dd className="text-muted-foreground">
                  {university.englishTest}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 font-medium">
                  <CalendarDays className="size-4" aria-hidden="true" />
                  Applications open
                </dt>
                <dd className="text-muted-foreground">
                  {university.applicationWindow}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 font-medium">
                  <CalendarDays className="size-4" aria-hidden="true" />
                  Intakes
                </dt>
                <dd className="text-muted-foreground">
                  {university.intakes.join(", ")}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <Wallet className="size-5 text-primary" aria-hidden="true" />
              Cost and scholarships
            </h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="font-medium">Cost band</dt>
                <dd className="text-muted-foreground">{university.costBand}</dd>
              </div>
              <div>
                <dt className="font-medium">Scholarships</dt>
                <dd className="text-muted-foreground">
                  {university.scholarships}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-muted-foreground">
              Tuition and living costs change each year. Confirm the latest
              figures and funding deadlines with the university.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
            <FileText className="size-5 text-primary" aria-hidden="true" />
            Documents checklist
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {university.documents.map((document) => (
              <li key={document} className="flex items-start gap-2 text-sm">
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{document}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <UniversityVerification
        universityId={university.id}
        universityName={university.name}
      />
    </div>
  );
}
