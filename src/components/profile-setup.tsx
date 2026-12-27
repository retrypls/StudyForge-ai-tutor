"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { GRADES, BOARDS } from "@/lib/ai/syllabus";

export function ProfileSetup({
  initialGrade = "10",
  initialBoard = "CBSE",
  hasProfile = false,
}: {
  initialGrade?: string;
  initialBoard?: string;
  hasProfile?: boolean;
}) {
  const router = useRouter();
  const [grade, setGrade] = useState(String(initialGrade));
  const [board, setBoard] = useState(
    (BOARDS as readonly string[]).includes(initialBoard)
      ? initialBoard
      : "CBSE",
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grade: Number(grade), board }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.error ?? "We could not save your profile. Try again.");
        return;
      }

      toast.success(hasProfile ? "Grade and board updated" : "Profile saved");
      router.refresh();
    } catch {
      setError("Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold">
            {hasProfile ? "Your grade and board" : "Set your grade and board"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {hasProfile
              ? "Change these any time — worksheets and the tutor will use your latest choice."
              : "We use this to match worksheets and the tutor to your syllabus."}
          </p>
        </div>

        <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-4">
          <div className="space-y-2">
            <Label htmlFor="grade">Grade</Label>
            <Select value={grade} onValueChange={setGrade}>
              <SelectTrigger id="grade" className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GRADES.map((value) => (
                  <SelectItem key={value} value={String(value)}>
                    Grade {value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="board">Board</Label>
            <Select value={board} onValueChange={setBoard}>
              <SelectTrigger id="board" className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BOARDS.map((value) => (
                  <SelectItem key={value} value={value}>
                    {value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button type="submit" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
                Saving…
              </>
            ) : hasProfile ? (
              "Save changes"
            ) : (
              "Save profile"
            )}
          </Button>

          {error ? (
            <p className="w-full text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}
