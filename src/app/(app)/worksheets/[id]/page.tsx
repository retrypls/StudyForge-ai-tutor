"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Lightbulb, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Question = {
  id: string;
  position: number;
  type: string;
  prompt: string;
  options: string[];
  leftOptions: string[];
  hint: string | null;
};

type WorksheetMeta = {
  id: string;
  title: string;
  subject: string;
  difficulty: string;
  mode: "test" | "practice";
};

type AnswerValue = string | Record<string, string>;

export default function WorksheetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const [worksheet, setWorksheet] = useState<WorksheetMeta | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [checked, setChecked] = useState<
    Record<string, { correct: boolean; hint: string | null; explanation: string | null }>
  >({});
  const [checking, setChecking] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [startedAt] = useState(() => Date.now());

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { id } = await params;
    const response = await fetch(`/api/worksheets/${id}`);
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error ?? "We could not open this worksheet.");
      setLoading(false);
      return;
    }
    const data = await response.json();
    setWorksheet(data.worksheet);
    setQuestions(data.questions);
    setLoading(false);
  }, [params]);

  useEffect(() => {
    void load();
  }, [load]);

  const answeredCount = useMemo(
    () => questions.filter((question) => answers[question.id]).length,
    [answers, questions],
  );

  function setAnswer(id: string, value: AnswerValue) {
    setAnswers((previous) => ({ ...previous, [id]: value }));
    setChecked((previous) => {
      if (!previous[id]) return previous;
      const next = { ...previous };
      delete next[id];
      return next;
    });
  }

  async function checkAnswer(question: Question) {
    const value = answers[question.id];
    if (!value) return;
    setChecking(question.id);
    const response = await fetch(`/api/worksheets/${worksheet!.id}/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: question.id, answer: value }),
    });
    const data = await response.json().catch(() => ({}));
    setChecking(null);

    if (!response.ok) {
      setError(data.error ?? "We could not check that answer.");
      return;
    }

    setChecked((previous) => ({
      ...previous,
      [question.id]: {
        correct: data.correct,
        hint: data.hint ?? null,
        explanation: data.explanation ?? null,
      },
    }));
  }

  async function submit() {
    setSubmitting(true);
    setError(null);

    const response = await fetch("/api/attempts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        worksheetId: worksheet!.id,
        durationSeconds: Math.round((Date.now() - startedAt) / 1000),
        answers,
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      setError(data.error ?? "We could not submit your answers. Try again.");
      setSubmitting(false);
      return;
    }

    toast.success(`Scored ${data.review.percentage}%`);
    router.push(`/results/${data.attempt.id}`);
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (error && !worksheet) {
    return (
      <Card>
        <CardContent className="space-y-3">
          <p className="font-medium">{error}</p>
          <Button variant="outline" onClick={() => void load()}>
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  const isPractice = worksheet?.mode === "practice";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">
          {worksheet?.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {worksheet?.subject} · {worksheet?.difficulty} ·{" "}
          {isPractice ? "practice mode with hints" : "test mode"}
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {answeredCount} of {questions.length} answered
          </span>
        </div>
        <Progress value={questions.length ? (answeredCount / questions.length) * 100 : 0} />
      </div>

      {questions.map((question, index) => {
        const result = checked[question.id];
        return (
          <Card key={question.id}>
            <CardContent className="space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Question {index + 1} · {question.type.replace("_", " ")}
                </p>
                <p className="whitespace-pre-line font-medium">{question.prompt}</p>
              </div>

              {question.type === "mcq" || question.type === "true_false" ? (
                <RadioGroup
                  value={(answers[question.id] as string) ?? ""}
                  onValueChange={(value) => setAnswer(question.id, value)}
                >
                  {question.options.map((option) => (
                    <div
                      key={option}
                      className="flex items-center gap-3 rounded-lg border p-3"
                    >
                      <RadioGroupItem value={option} id={`${question.id}-${option}`} />
                      <Label
                        htmlFor={`${question.id}-${option}`}
                        className="cursor-pointer font-normal"
                      >
                        {option}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              ) : null}

              {question.type === "fill_blank" ? (
                <div className="space-y-2">
                  <Label htmlFor={question.id}>Your answer</Label>
                  <Input
                    id={question.id}
                    value={(answers[question.id] as string) ?? ""}
                    onChange={(event) => setAnswer(question.id, event.target.value)}
                    placeholder="Type the missing word"
                  />
                </div>
              ) : null}

              {question.type === "short_answer" ? (
                <div className="space-y-2">
                  <Label htmlFor={question.id}>Your answer</Label>
                  <Textarea
                    id={question.id}
                    value={(answers[question.id] as string) ?? ""}
                    onChange={(event) => setAnswer(question.id, event.target.value)}
                    placeholder="Answer in one or two words"
                    className="min-h-20"
                  />
                </div>
              ) : null}

              {question.type === "match" ? (
                <div className="space-y-3">
                  {question.leftOptions.map((left) => {
                    const current =
                      (answers[question.id] as Record<string, string>)?.[left] ?? "";
                    return (
                      <div
                        key={left}
                        className="grid gap-2 sm:grid-cols-[1fr_1.4fr] sm:items-center"
                      >
                        <span className="text-sm font-medium">{left}</span>
                        <Select
                          value={current}
                          onValueChange={(value) =>
                            setAnswer(question.id, {
                              ...((answers[question.id] as Record<string, string>) ?? {}),
                              [left]: value,
                            })
                          }
                        >
                          <SelectTrigger aria-label={`Meaning for ${left}`}>
                            <SelectValue placeholder="Choose the meaning" />
                          </SelectTrigger>
                          <SelectContent>
                            {question.options.map((option) => (
                              <SelectItem key={option} value={option}>
                                {option}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              {isPractice ? (
                <div className="space-y-3 border-t pt-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void checkAnswer(question)}
                      disabled={!answers[question.id] || checking === question.id}
                    >
                      {checking === question.id ? (
                        <>
                          <Loader2 className="mr-2 size-3.5 animate-spin" aria-hidden="true" />
                          Checking…
                        </>
                      ) : (
                        "Check answer"
                      )}
                    </Button>
                    {result ? (
                      <span
                        className={
                          result.correct
                            ? "text-sm font-medium text-emerald-700 dark:text-emerald-400"
                            : "text-sm font-medium text-destructive"
                        }
                      >
                        {result.correct ? "Correct" : "Not quite"}
                      </span>
                    ) : null}
                  </div>

                  {result && !result.correct && result.hint ? (
                    <p className="flex items-start gap-2 rounded-lg bg-muted p-3 text-sm">
                      <Lightbulb
                        className="mt-0.5 size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>
                        <span className="font-medium">Hint: </span>
                        {result.hint}
                      </span>
                    </p>
                  ) : null}
                </div>
              ) : null}
            </CardContent>
          </Card>
        );
      })}

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={submit} disabled={submitting || answeredCount === 0}>
          {submitting ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
              Scoring…
            </>
          ) : (
            "Submit worksheet"
          )}
        </Button>
        <p className="text-sm text-muted-foreground">
          {answeredCount < questions.length
            ? `${questions.length - answeredCount} questions left unanswered`
            : "All questions answered"}
        </p>
      </div>
    </div>
  );
}
