"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  HelpCircle,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type {
  CheckStatus,
  UniversityVerificationReport,
} from "@/lib/ai/verify-university";

const STATUS_META: Record<
  CheckStatus,
  { label: string; className: string; Icon: typeof ShieldCheck }
> = {
  verified: {
    label: "Looks right",
    className: "text-emerald-700 dark:text-emerald-400",
    Icon: ShieldCheck,
  },
  caution: {
    label: "Check wording",
    className: "text-amber-700 dark:text-amber-400",
    Icon: AlertTriangle,
  },
  confirm: {
    label: "Confirm on official site",
    className: "text-sky-700 dark:text-sky-400",
    Icon: HelpCircle,
  },
};

export function UniversityVerification({
  universityId,
  universityName,
}: {
  universityId: string;
  universityName: string;
}) {
  const [report, setReport] = useState<UniversityVerificationReport | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const runCheck = useCallback(async () => {
    setLoading(true);
    setError(null);
    setReport(null);
    setCheckedAt(null);

    try {
      const response = await fetch("/api/universities/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: universityId }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(
          data.error ??
            "The AI double-check is not available right now. Please confirm the details on the official website.",
        );
        return;
      }

      setReport(data.report as UniversityVerificationReport);
      setCheckedAt(data.checkedAt ?? null);
    } catch {
      setError(
        "We could not run the AI double-check. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [universityId]);

  useEffect(() => {
    void runCheck();
  }, [runCheck]);

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold">
              Double-check with AI
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              We asked the AI to review the {universityName} profile for
              anything generic, course-dependent or likely to change.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void runCheck()}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw aria-hidden="true" />
            )}
            Check again
          </Button>
        </div>

        {loading ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Reviewing every section…
          </p>
        ) : null}

        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}

        {report && !loading ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">
                Confidence: {report.confidence}
              </Badge>
              {checkedAt ? (
                <span className="text-xs text-muted-foreground">
                  Checked{" "}
                  {new Date(checkedAt).toLocaleString("en-IN", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              ) : null}
            </div>

            <p className="rounded-lg bg-muted p-3 text-sm">{report.summary}</p>

            <ul className="space-y-2">
              {report.checks.map((check) => {
                const meta = STATUS_META[check.status];
                const Icon = meta.Icon;
                return (
                  <li
                    key={check.section}
                    className="flex items-start gap-3 rounded-lg border p-3"
                  >
                    <Icon
                      className={`mt-0.5 size-4 shrink-0 ${meta.className}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        {check.section}{" "}
                        <span className={`font-normal ${meta.className}`}>
                          · {meta.label}
                        </span>
                      </p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {check.note}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>

            {report.toConfirm.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-medium">
                  Confirm these before you apply
                </p>
                <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {report.toConfirm.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <p className="text-xs text-muted-foreground">
              This is an AI sanity check, not an official source. Always confirm
              fees, deadlines and entry requirements on the university&apos;s
              official website before applying.
            </p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
