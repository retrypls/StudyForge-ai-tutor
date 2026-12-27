"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Lightbulb, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { clearDraft, loadDraft, saveDraft } from "@/lib/worksheet-draft";
import { DeleteWorksheetButton } from "@/components/delete-worksheet-button";

export type RunnerQuestion = {
  id: string;
  position: number;
  type: string;
  prompt: string;
  options: string[];
  leftOptions: string[];
  hints: string[];
};

export type RunnerWorksheet = {
  id: string;
  title: string;
  subject: string;
  difficulty: string;
  mode: "test" | "practice";
};

type AnswerValue = string | Record<string, string>;

function hasAnyAnswer(value: AnswerValue | undefined) {
  if (!value) return false;
  if (typeof value === "string") return value.trim().length > 0;
  return Object.values(value).some((entry) => entry.trim().length > 0);
}

function isCompleteAnswer(
  question: RunnerQuestion,
  value: AnswerValue | undefined,
) {
  if (!hasAnyAnswer(value)) return false;
  if (question.type === "match") {
    const map = value as Record<string, string>;
    return (
      question.leftOptions.length > 0 &&
      question.leftOptions.every((left) => Boolean(map[left]?.trim()))
    );
  }
  return true;
}

export function WorksheetRunner({
  worksheet,
  questions,
}: {
  worksheet: RunnerWorksheet;
  questions: RunnerQuestion[];
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [checked, setChecked] = useState<
    Record<string, { correct: boolean; hint: string | null }>
  >({});
  const [hintsUsed, setHintsUsed] = useState<Record<string, number>>({});
  const [checking, setChecking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const [restoring, setRestoring] = useState(true);
  const hydrated = useRef(false);
  const answersRef = useRef(answers);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    let active = true;
    void loadDraft(worksheet.id).then((draft) => {
      if (!active) return;
      if (draft) {
        setAnswers(draft.answers ?? {});
        setChecked(draft.checked ?? {});
        setHintsUsed(draft.hintsUsed ?? {});
      }
      hydrated.current = true;
      setRestoring(false);
    });
    return () => {
      active = false;
    };
  }, [worksheet.id]);

  useEffect(() => {
    if (!hydrated.current) return;
    void saveDraft({
      worksheetId: worksheet.id,
      answers,
      checked,
      hintsUsed,
      updatedAt: Date.now(),
    });
  }, [answers, checked, hintsUsed, worksheet.id]);

  const answeredCount = useMemo(
    () =>
      questions.filter((question) =>
        isCompleteAnswer(question, answers[question.id]),
      ).length,
    [answers, questions],
  );

  function setAnswer(id: string, value: AnswerValue) {
    setAnswers((previous) => ({ ...previous, [id]: value }));
    setChecked((previous) => {
      if (!(id in previous)) return previous;
      const next = { ...previous };
      delete next[id];
      return next;
    });
  }

  async function checkAnswer(question: RunnerQuestion) {
    const value = answers[question.id];
    if (!hasAnyAnswer(value) || checking) return;

    const submittedValue = JSON.stringify(value);
    setChecking(question.id);
    setError(null);

    try {
      const response = await fetch(`/api/worksheets/${worksheet.id}/check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: question.id, answer: value }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.error ?? "We could not check that answer.");
        return;
      }

      const correct = Boolean(data.correct);

      // Drop the verdict if the student edited the answer while it was in flight.
      if (JSON.stringify(answersRef.current[question.id]) !== submittedValue) {
        return;
      }

      setChecked((previous) => ({
        ...previous,
        [question.id]: {
          correct,
          hint: data.hint ?? null,
        },
      }));

      if (!correct && data.hint) {
        setHintsUsed((previous) => {
          const used = previous[question.id] ?? 0;
          if (used > 0) return previous;
          return { ...previous, [question.id]: 1 };
        });
      }
    } catch {
      setError(
        "We could not reach the server. Check your connection and try again.",
      );
    } finally {
      setChecking(null);
    }
  }

  function revealHint(question: RunnerQuestion) {
    const available = question.hints.length;
    if (available === 0) return;
    setHintsUsed((previous) => {
      const used = previous[question.id] ?? 0;
      if (used >= available) return previous;
      return { ...previous, [question.id]: used + 1 };
    });
  }

  async function submit() {
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          worksheetId: worksheet.id,
          durationSeconds: Math.round((Date.now() - startedAt) / 1000),
          answers,
          hintsUsed,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.error ?? "We could not submit your answers. Try again.");
        setSubmitting(false);
        return;
      }

      toast.success(`Scored ${data.review.percentage}%`);
      await clearDraft(worksheet.id);
      router.push(`/results/${data.attempt.id}`);
    } catch {
      setError(
        "We could not reach the server. Check your connection and try again.",
      );
      setSubmitting(false);
    }
  }

  const isPractice = worksheet.mode === "practice";

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">{worksheet.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {worksheet.subject} · {worksheet.difficulty} ·{" "}
            {isPractice ? "practice mode with hints" : "test mode"}
          </p>
        </div>
        <DeleteWorksheetButton
          worksheetId={worksheet.id}
          title={worksheet.title}
          redirectTo="/dashboard"
          label="Delete"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {restoring
              ? "Restoring saved answers…"
              : `${answeredCount} of ${questions.length} answered`}
          </span>
        </div>
        <Progress
          value={questions.length ? (answeredCount / questions.length) * 100 : 0}
        />
      </div>

      {questions.map((question, index) => {
        const result = checked[question.id];
        const usedHints = hintsUsed[question.id] ?? 0;
        const hintsAvailable = question.hints.length;
        const earnedMarks = result?.correct
          ? usedHints === 0
            ? 3
            : usedHints === 1
              ? 2
              : 1
          : 0;
        const revealedHints = question.hints.slice(0, usedHints);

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
                  disabled={restoring}
                >
                  {question.options.map((option, optionIndex) => {
                    const optionId = `${question.id}-option-${optionIndex}`;
                    return (
                      <div
                        key={option}
                        className="flex items-center gap-3 rounded-lg border p-3"
                      >
                        <RadioGroupItem value={option} id={optionId} />
                        <Label
                          htmlFor={optionId}
                          className="cursor-pointer font-normal"
                        >
                          {option}
                        </Label>
                      </div>
                    );
                  })}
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
                    disabled={restoring}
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
                    disabled={restoring}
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
                              ...((answers[question.id] as Record<string, string>) ??
                                {}),
                              [left]: value,
                            })
                          }
                          disabled={restoring}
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
                      disabled={
                        !hasAnyAnswer(answers[question.id]) ||
                        checking !== null ||
                        restoring
                      }
                    >
                      {checking === question.id ? (
                        <>
                          <Loader2
                            className="mr-2 size-3.5 animate-spin"
                            aria-hidden="true"
                          />
                          Checking…
                        </>
                      ) : (
                        "Check answer"
                      )}
                    </Button>

                    {!result?.correct && hintsAvailable > 0 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => revealHint(question)}
                        disabled={usedHints >= hintsAvailable || restoring}
                      >
                        <Lightbulb aria-hidden="true" />
                        {usedHints >= hintsAvailable
                          ? "No more hints"
                          : usedHints === 0
                            ? "Show hint"
                            : "Show next hint"}
                      </Button>
                    ) : null}

                    <span className="text-xs text-muted-foreground">
                      {hintsAvailable > 0
                        ? `Hints used: ${usedHints} of ${hintsAvailable}`
                        : "No hints for this question"}
                    </span>

                    {result ? (
                      <span
                        className={
                          result.correct
                            ? "text-sm font-medium text-emerald-700 dark:text-emerald-400"
                            : "text-sm font-medium text-destructive"
                        }
                      >
                        {result.correct
                          ? `Correct · ${earnedMarks}/3 marks`
                          : "Not quite"}
                      </span>
                    ) : null}
                  </div>

                  {revealedHints.length > 0 && !result?.correct ? (
                    <ul className="space-y-2">
                      {revealedHints.map((hint, hintIndex) => (
                        <li
                          key={hintIndex}
                          className="flex items-start gap-2 rounded-lg bg-muted p-3 text-sm"
                        >
                          <Lightbulb
                            className="mt-0.5 size-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span>
                            <span className="font-medium">
                              Hint {hintIndex + 1}:{" "}
                            </span>
                            {hint}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {result?.correct && usedHints > 0 ? (
                    <p className="text-sm text-muted-foreground">
                      You earned {earnedMarks}/3 marks because you used{" "}
                      {usedHints} hint{usedHints === 1 ? "" : "s"}.
                    </p>
                  ) : null}

                  {result && !result.correct ? (
                    <p className="text-sm text-muted-foreground">
                      Not quite. Use a hint to narrow it down, then try again.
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
        <Button
          onClick={submit}
          disabled={submitting || restoring || answeredCount === 0}
        >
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
