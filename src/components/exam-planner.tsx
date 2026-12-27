"use client";

import { useState } from "react";
import { CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EXAMS, buildStudyPlan, type StudyPlan } from "@/lib/ai/exams";

function todayIsoDate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function ExamPlanner() {
  const [examId, setExamId] = useState(EXAMS[0].id);
  const [examDate, setExamDate] = useState("");
  const [currentBand, setCurrentBand] = useState("");
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const minDate = todayIsoDate();

  function createPlan() {
    if (!examDate) {
      setPlan(null);
      setError("Choose the date you plan to take the exam.");
      return;
    }
    if (examDate < minDate) {
      setPlan(null);
      setError("Choose an exam date in the future.");
      return;
    }
    setError(null);
    const built = buildStudyPlan(examId, examDate, currentBand);
    if (!built) {
      setPlan(null);
      setError("Choose a valid exam date in the future.");
      return;
    }
    setPlan(built);
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="exam">Exam</Label>
              <Select value={examId} onValueChange={setExamId}>
                <SelectTrigger id="exam">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXAMS.map((exam) => (
                    <SelectItem key={exam.id} value={exam.id}>
                      {exam.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="exam-date">Exam date</Label>
              <Input
                id="exam-date"
                type="date"
                min={minDate}
                value={examDate}
                onChange={(event) => setExamDate(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="current">Current score (optional)</Label>
              <Input
                id="current"
                value={currentBand}
                onChange={(event) => setCurrentBand(event.target.value)}
                placeholder="e.g. 6.5 band"
              />
            </div>
          </div>

          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          <Button onClick={createPlan}>
            <CalendarClock className="mr-2 size-4" aria-hidden="true" />
            Build study plan
          </Button>
        </CardContent>
      </Card>

      {plan ? (
        <div className="space-y-4">
          <div>
            <h3 className="font-display text-xl font-semibold">
              {plan.exam.name} plan
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {plan.weeks} weeks, about {plan.weeklyHours} focused hours a week.{" "}
              {plan.exam.targetBand}.
            </p>
          </div>

          <ul className="space-y-3">
            {plan.weeks_plan.map((week) => (
              <li key={week.week}>
                <Card>
                  <CardContent className="space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-medium">
                        Week {week.week} — {week.focus}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {week.milestone}
                      </p>
                    </div>
                    <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                      {week.tasks.map((task) => (
                        <li key={task}>{task}</li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
