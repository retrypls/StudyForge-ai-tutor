import Link from "next/link";
import {
  ArrowRight,
  Compass,
  FileStack,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserMenu } from "@/components/user-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { getSession } from "@/lib/session";

const features = [
  {
    icon: FileStack,
    title: "Worksheets from your own material",
    body: "Upload a PDF, document, presentation or image. Choose 1 to 100 questions, three difficulty levels, and test or practice mode.",
  },
  {
    icon: MessageCircle,
    title: "A tutor that knows your chapter",
    body: "Ask a doubt and get an answer drawn from your uploaded material, with a worked example and the next step to revise.",
  },
  {
    icon: Compass,
    title: "Guidance for grades 11 and 12",
    body: "Compare universities across ten countries, plan for IELTS, TOEFL, SAT, GRE or GMAT, and see where you stand.",
  },
];

const steps = [
  {
    step: "01",
    title: "Add your material",
    body: "Upload the chapter or paste your notes. We read the text and keep it with your account.",
  },
  {
    step: "02",
    title: "Build the worksheet",
    body: "Pick the number of questions, difficulty and mode. Questions come straight from your material.",
  },
  {
    step: "03",
    title: "Practise and review",
    body: "Practise with hints on every mistake, then read the answer key and your performance review.",
  },
];

export default async function Home() {
  const session = await getSession();
  const appHref = session?.user
    ? "/dashboard"
    : "/auth/sign-in?redirectTo=/dashboard";

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex min-h-16 w-full max-w-5xl items-center justify-between gap-2 px-4">
          <Link href="/" className="flex min-w-0 items-center gap-2">
            <Sparkles className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <span className="font-display text-lg font-semibold">StudyForge</span>
          </Link>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {session?.user ? (
              <Button asChild size="sm" className="hidden sm:inline-flex">
                <Link href={appHref}>Open the app</Link>
              </Button>
            ) : null}
            <UserMenu />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto w-full max-w-5xl px-4 py-14 sm:py-28">
          <p className="text-xs font-medium uppercase tracking-widest text-primary sm:text-sm">
            For CBSE and ICSE students, grades 8 to 12
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-3xl font-semibold leading-tight sm:text-6xl">
            Turn any chapter into a worksheet. Get your doubts answered.
          </h1>
          <p className="mt-5 max-w-xl text-base text-muted-foreground sm:mt-6 sm:text-lg">
            Upload your material, set the difficulty and the number of
            questions, and practice with hints on every mistake. Your scores
            stay with you.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/auth/sign-up">
                Create your account
                <ArrowRight className="ml-2 size-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
              <Link href="/auth/sign-in">I already have an account</Link>
            </Button>
          </div>
        </section>

        <section className="border-y bg-muted/40">
          <div className="mx-auto grid w-full max-w-5xl gap-7 px-4 py-12 sm:grid-cols-3 sm:gap-8 sm:py-16">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title}>
                  <Icon className="size-5 text-primary" aria-hidden="true" />
                  <h2 className="mt-3 font-display text-xl font-semibold sm:mt-4">
                    {feature.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {feature.body}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mx-auto w-full max-w-5xl px-4 py-12 sm:py-16">
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">
            How it works
          </h2>
          <div className="mt-6 grid gap-6 sm:mt-8 sm:grid-cols-3 sm:gap-8">
            {steps.map((item) => (
              <div key={item.step}>
                <p className="text-sm font-semibold text-primary">{item.step}</p>
                <h3 className="mt-2 font-medium">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t bg-muted/40">
          <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:py-16">
            <div className="flex flex-col items-start gap-5 rounded-2xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-8">
              <div className="flex items-start gap-4">
                <ShieldCheck
                  className="mt-0.5 size-5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="font-display text-xl font-semibold">
                    Your account keeps your progress
                  </h2>
                  <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                    Worksheets, attempts and scores are private to your account
                    and available on any device you sign in from.
                  </p>
                </div>
              </div>
              <Button asChild className="w-full sm:w-auto">
                <Link href="/auth/sign-up">Get started</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>StudyForge — worksheets, tutoring and university guidance.</span>
          <Link
            href="/auth/sign-in"
            className="font-medium text-foreground underline underline-offset-4"
          >
            Sign in
          </Link>
        </div>
      </footer>
    </div>
  );
}
