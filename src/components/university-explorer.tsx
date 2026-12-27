"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import type { University, UniversityGuidance } from "@/lib/ai/universities";

export function UniversityExplorer({
  universities,
  countries,
  guidance,
}: {
  universities: University[];
  countries: string[];
  guidance: UniversityGuidance | null;
}) {
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("All");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return universities.filter((university) => {
      if (country !== "All" && university.country !== country) return false;
      if (!q) return true;
      return (
        university.name.toLowerCase().includes(q) ||
        university.city.toLowerCase().includes(q) ||
        university.fields.some((field) => field.toLowerCase().includes(q))
      );
    });
  }, [universities, query, country]);

  return (
    <div className="space-y-4">
      {guidance ? (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <Sparkles
                className="mt-0.5 size-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-xl font-semibold">
                  Suggested for you
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {guidance.headline}
                </p>
              </div>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {guidance.suggestions.map(({ university, reason }) => (
                <li key={university.id}>
                  <Link
                    href={`/undergrad/${university.id}`}
                    className="flex h-full w-full flex-col rounded-lg border bg-background p-3 text-left transition-colors hover:bg-muted/60"
                  >
                    <p className="font-medium">{university.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {university.city}, {university.country}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{reason}</p>
                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary">
                      Explore in depth
                      <ArrowRight className="size-3" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">
            No score-based suggestions yet
          </p>
          <p className="mt-1">
            Complete a worksheet so we can suggest universities that match your
            score.{" "}
            <Link
              href="/worksheets/new"
              className="font-medium text-foreground underline underline-offset-4"
            >
              Build a worksheet
            </Link>
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="w-full min-w-0 flex-1 space-y-2">
          <Label htmlFor="search">Search universities</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Name, city or subject"
              className="pl-9"
            />
          </div>
        </div>
        <div className="w-full space-y-2 sm:w-48">
          <Label htmlFor="country">Country</Label>
          <Select value={country} onValueChange={setCountry}>
            <SelectTrigger id="country">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All countries</SelectItem>
              {countries.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        {results.length} of {universities.length} universities across{" "}
        {countries.length} countries
      </p>

      <ul className="grid gap-3 sm:grid-cols-2">
        {results.map((university) => (
          <li key={university.id}>
            <Link
              href={`/undergrad/${university.id}`}
              className="flex h-full w-full flex-col rounded-xl border p-4 text-left transition-colors hover:bg-muted/50"
            >
              <p className="font-medium">{university.name}</p>
              <p className="text-sm text-muted-foreground">
                {university.city}, {university.country}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {university.fields.slice(0, 3).join(" · ")}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary">
                Explore in depth
                <ArrowRight className="size-3" aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {results.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">No match</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try a different country, or search by subject such as engineering.
          </p>
        </div>
      ) : null}
    </div>
  );
}
