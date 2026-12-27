import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  Languages,
  Lightbulb,
  ListChecks,
  MapPin,
  Target,
  Wallet,
} from "lucide-react";
import { db } from "@/lib/db";
import { attempt, worksheet } from "@/lib/db/app-schema";
import { getSession } from "@/lib/session";
import {
  FIELD_GUIDES,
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

const DOCUMENT_GUIDES: Record<string, string> = {
  Passport: "Valid for at least six months beyond your planned arrival date.",
  "Academic transcripts":
    "Class 10 and 12 marksheets, plus predicted grades if your results are pending.",
  "Academic certificates":
    "Originals plus certified English translations where needed.",
  "SAT or ACT scores": "Send official score reports if the university requires them.",
  "SAT / ACT": "Check whether the course requires official score reports.",
  "Recommendations and essays":
    "Ask teachers early and share your CV and a short draft with them.",
  "Proof of English proficiency":
    "Book IELTS or TOEFL early so results arrive before the deadline.",
  "English test result": "Make sure your band meets the exact course requirement.",
  "Personal statement and reference":
    "One page on why this course and university, plus one academic reference.",
  "Study permit": "Apply after your offer; keep proof of funds ready.",
  "Genuine student evidence":
    "Show that the course fits your goals and that you can fund your studies.",
  "School certificates":
    "Originals plus certified translations if they are not in English.",
  "Language certificate":
    "IELTS, TOEFL or a recognised German certificate depending on the course.",
  "Blocked account or scholarship proof":
    "Proof that you can cover living costs while you study.",
  "CAS or offer letter": "Your acceptance document for the student visa.",
  "Student pass approval": "Apply early — this can take several weeks.",
  "Certificate of student eligibility": "Issued by the university for your visa.",
  "Indemnity or funding proof": "Check the exact financial proof the visa office asks for.",
  "Acceptance and accommodation details":
    "Keep offer and housing confirmation ready for the visa application.",
};

const APPLICATION_STEPS = [
  {
    title: "Shortlist 3–5 courses",
    detail:
      "Read the official course pages for prerequisites, specialisations and cut-offs before you apply.",
  },
  {
    title: "Meet academic and language requirements",
    detail:
      "Book English or entrance tests early so that official scores reach the university before the deadline.",
  },
  {
    title: "Prepare your documents",
    detail:
      "Collect transcripts, passport, references and essays. Ask for certified translations if needed.",
  },
  {
    title: "Submit within the application window",
    detail:
      "Apply as soon as the portal opens — some courses fill early or have separate scholarship deadlines.",
  },
  {
    title: "Track deadlines and interviews",
    detail:
      "Check your email regularly and respond quickly to requests for extra documents or an interview.",
  },
  {
    title: "Accept the offer and arrange your visa",
    detail:
      "Pay any deposit, then apply for the student visa or pass with proof of funds and accommodation.",
  },
  {
    title: "Apply for scholarships and housing",
    detail:
      "Scholarships and accommodation often have separate deadlines that fall earlier than admission.",
  },
];

const BUDGET_ITEMS = [
  "Tuition and any course or lab fees",
  "Accommodation and meals",
  "Health insurance and student services",
  "Visa fees, flights and settling-in costs",
];

function documentGuide(document: string): string {
  return (
    DOCUMENT_GUIDES[document] ??
    "Arrange a clear scanned copy and check whether a certified translation is needed."
  );
}

function fieldGuide(field: string): string {
  return (
    FIELD_GUIDES[field] ??
    "Check the official course page for modules, prerequisites and specialisations."
  );
}

export default async function UniversityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const university = getUniversityById(id);
  if (!university) notFound();

  const session = await getSession();
  if (!session?.user) redirect("/auth/sign-in?redirectTo=/undergrad");
  const attempts = await db
    .select({
      score: attempt.score,
      total: attempt.total,
      subject: worksheet.subject,
    })
    .from(attempt)
    .innerJoin(worksheet, eq(attempt.worksheetId, worksheet.id))
    .where(eq(attempt.userId, session.user.id))
    .orderBy(desc(attempt.createdAt))
    .limit(50);

  const totalScore = attempts.reduce((sum, row) => sum + row.score, 0);
  const totalMarks = attempts.reduce((sum, row) => sum + row.total, 0);
  const averageScore = totalMarks
    ? Math.round((totalScore / totalMarks) * 100)
    : null;
  const fit =
    averageScore !== null ? universityFit(university, averageScore) : null;
  const selectivityLabel = SELECTIVITY_LABEL[university.selectivity];

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/undergrad">
          <ArrowLeft aria-hidden="true" />
          All universities
        </Link>
      </Button>

      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{university.country}</Badge>
                <Badge variant="outline">{university.type}</Badge>
                <Badge variant="outline">{selectivityLabel}</Badge>
              </div>
              <h1 className="font-display text-3xl font-semibold">
                {university.name}
              </h1>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="size-4" aria-hidden="true" />
                {university.city}, {university.country}
              </p>
            </div>

            {university.website ? (
              <div className="flex flex-wrap gap-2">
                <Button asChild>
                  <a
                    href={university.website}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Globe aria-hidden="true" />
                    Visit official website
                    <ExternalLink aria-hidden="true" />
                  </a>
                </Button>
              </div>
            ) : null}
          </div>

          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
            {university.name} is a {selectivityLabel.toLowerCase()}{" "}
            {university.type.toLowerCase()} in {university.city},{" "}
            {university.country}. Subject areas listed for this university
            include {university.fields.join(", ")}. {university.notes}
          </p>

          {university.website ? (
            <p className="text-xs text-muted-foreground">
              Want to verify details or check current fees, deadlines and
              course requirements?{" "}
              <a
                href={university.website}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-foreground underline underline-offset-4"
              >
                Open the official {university.name} website
              </a>
              .
            </p>
          ) : null}
        </CardContent>
      </Card>

      {fit ? (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex items-start gap-3">
            <Target
              className="mt-0.5 size-5 shrink-0 text-primary"
              aria-hidden="true"
            />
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
              <Target
                className="mt-0.5 size-5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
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
          <CardContent className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <GraduationCap className="size-5 text-primary" aria-hidden="true" />
              Overview
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {university.notes} This is a {selectivityLabel.toLowerCase()}{" "}
              {university.type.toLowerCase()} based in {university.city},{" "}
              {university.country}. Use this profile as a starting point, then
              confirm course-level details on the official website.
            </p>
            <dl className="grid gap-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Type</dt>
                <dd className="text-right font-medium">{university.type}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Selectivity</dt>
                <dd className="text-right font-medium">{selectivityLabel}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Location</dt>
                <dd className="text-right font-medium">
                  {university.city}, {university.country}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Intakes</dt>
                <dd className="text-right font-medium">
                  {university.intakes.join(", ")}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <BookOpen className="size-5 text-primary" aria-hidden="true" />
              Programmes and fields
            </h2>
            <ul className="space-y-3">
              {university.fields.map((field) => (
                <li key={field} className="rounded-lg border p-3">
                  <p className="text-sm font-medium">{field}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {fieldGuide(field)}
                  </p>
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
          <CardContent className="space-y-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <ClipboardList
                className="size-5 text-primary"
                aria-hidden="true"
              />
              Admissions
            </h2>
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="font-medium">Entrance tests</dt>
                <dd className="text-muted-foreground">
                  {university.entranceTests.length
                    ? university.entranceTests.join(", ")
                    : "Direct application with academic records"}
                </dd>
                <dd className="mt-1 text-xs text-muted-foreground">
                  Requirements can vary by course and year — check whether your
                  subject needs a specific test or score.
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
                <dd className="mt-1 text-xs text-muted-foreground">
                  Some courses accept alternative tests or waivers. Confirm the
                  minimum band for your programme.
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
                <dd className="mt-1 text-xs text-muted-foreground">
                  Portals can close earlier for competitive courses or
                  scholarships, so aim to apply early in the window.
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
                <dd className="mt-1 text-xs text-muted-foreground">
                  Not every course offers every intake. Confirm the start dates
                  for your subject.
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <ListChecks className="size-5 text-primary" aria-hidden="true" />
              How to apply, step by step
            </h2>
            <ol className="space-y-3">
              {APPLICATION_STEPS.map((step, index) => (
                <li key={step.title} className="flex gap-3 text-sm">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {index + 1}
                  </span>
                  <span>
                    <span className="block font-medium">{step.title}</span>
                    <span className="block text-muted-foreground">
                      {step.detail}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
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
                <dd className="mt-1 text-xs text-muted-foreground">
                  Tuition is only part of the total. Plan for the full cost of
                  studying abroad, not just the course fee.
                </dd>
              </div>
              <div>
                <dt className="font-medium">Scholarships</dt>
                <dd className="text-muted-foreground">
                  {university.scholarships}
                </dd>
                <dd className="mt-1 text-xs text-muted-foreground">
                  Scholarships usually need a separate application with
                  transcripts, essays and sometimes proof of financial need.
                </dd>
              </div>
            </dl>
            <div className="rounded-lg bg-muted/60 p-3">
              <p className="flex items-center gap-1.5 text-sm font-medium">
                <Lightbulb className="size-4 text-primary" aria-hidden="true" />
                What to budget for
              </p>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {BUDGET_ITEMS.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-0.5 size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-xs text-muted-foreground">
              Tuition and living costs change each year. Confirm the latest
              figures and funding deadlines with the university.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <ListChecks className="size-5 text-primary" aria-hidden="true" />
              Documents checklist
            </h2>
            <ul className="grid gap-3">
              {university.documents.map((document) => (
                <li key={document} className="flex items-start gap-2 text-sm">
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    <span className="block font-medium">{document}</span>
                    <span className="block text-muted-foreground">
                      {documentGuide(document)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="flex items-start gap-2 text-xs text-muted-foreground">
              <Clock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              Start collecting documents early — certified translations and
              official test reports can take weeks to arrange.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
            <FileText className="size-5 text-primary" aria-hidden="true" />
            Good to know
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {university.notes} Applications are often judged holistically, so
            strong academics alone may not be enough — your essays, references,
            projects and motivation for the course all matter. Compare the
            course structure, internship and research opportunities, and
            post-study work options before you commit.
          </p>
          {university.website ? (
            <Button asChild variant="outline" size="sm">
              <a
                href={university.website}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Globe aria-hidden="true" />
                Check details on the official website
                <ExternalLink aria-hidden="true" />
              </a>
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <div id="verification" className="scroll-mt-24">
        <UniversityVerification
          universityId={university.id}
          universityName={university.name}
        />
      </div>
    </div>
  );
}
