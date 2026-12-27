import type { University } from "./universities";
import { chatJSON, isLlmConfigured } from "./llm";

export type CheckStatus = "verified" | "caution" | "confirm";

export interface UniversityCheck {
  section: string;
  status: CheckStatus;
  note: string;
}

export interface UniversityVerificationReport {
  summary: string;
  confidence: "high" | "medium" | "low";
  checks: UniversityCheck[];
  toConfirm: string[];
}

function normalizeStatus(value: unknown): CheckStatus {
  const raw = String(value ?? "").toLowerCase();
  if (["verified", "ok", "accurate", "correct", "likely accurate"].includes(raw)) {
    return "verified";
  }
  if (["caution", "warning", "outdated", "likely outdated", "needs update"].some((part) => raw.includes(part))) {
    return "caution";
  }
  return "confirm";
}

function stringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean)
    .slice(0, 10);
}

/**
 * Asks the hosted model to sanity-check a university profile: which facts are
 * stable and plausible, which ones vary by course or change every year, and
 * what the student must confirm on the official website before applying.
 */
export async function verifyUniversityInfo(
  university: University,
): Promise<UniversityVerificationReport | null> {
  if (!isLlmConfigured()) return null;

  const profile = {
    name: university.name,
    country: university.country,
    city: university.city,
    type: university.type,
    selectivity: university.selectivity,
    fields: university.fields,
    entranceTests: university.entranceTests,
    englishTest: university.englishTest,
    applicationWindow: university.applicationWindow,
    intakes: university.intakes,
    costBand: university.costBand,
    scholarships: university.scholarships,
    documents: university.documents,
    notes: university.notes,
  };

  const payload = await chatJSON<{
    summary?: unknown;
    confidence?: unknown;
    checks?: unknown;
    toConfirm?: unknown;
  }>(
    `You are double-checking the information we show students about a university so that nothing misleading reaches them.

Review every field of this university profile:
${JSON.stringify(profile, null, 2)}

For each of these sections, decide whether the information is plausible and accurate enough to show, or whether it is generic, course-dependent, or changes often enough that the student must confirm it on the official website:
- Overview (type, city, country)
- Programmes / fields
- Entrance tests
- English requirement
- Application window
- Intakes
- Cost
- Scholarships
- Documents
- Notes

You cannot browse the live web. Do not invent exact fees, deadlines, rankings or URLs. Be honest: mark stable facts as "verified", mark things that sound generic or may be outdated as "caution", and mark course-dependent or year-dependent details as "confirm".

Return only JSON of this form:
{
  "summary": "<2-3 sentences on how reliable this profile is and what matters most to confirm>",
  "confidence": "high" | "medium" | "low",
  "checks": [
    {"section": "<section name>", "status": "verified" | "caution" | "confirm", "note": "<one short sentence>"}
  ],
  "toConfirm": ["<short action the student should take before applying>"]
}`,
    {
      system:
        "You are a careful university admissions fact-checker for Indian school students. You never invent live facts, fees, deadlines or links. You reply with valid JSON only.",
      temperature: 0,
      maxTokens: 1600,
      timeoutMs: 35_000,
    },
  );

  if (!payload || typeof payload !== "object") return null;

  const rawChecks = Array.isArray(payload.checks) ? payload.checks : [];
  const checks: UniversityCheck[] = [];
  for (const item of rawChecks.slice(0, 12)) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const section = String(record.section ?? "").trim();
    const note = String(record.note ?? "").trim();
    if (!section || !note) continue;
    checks.push({ section, status: normalizeStatus(record.status), note });
  }

  const confidenceRaw = String(payload.confidence ?? "medium").toLowerCase();
  const confidence: UniversityVerificationReport["confidence"] =
    confidenceRaw === "high" || confidenceRaw === "low"
      ? confidenceRaw
      : "medium";

  const summary =
    String(payload.summary ?? "").trim() ||
    "We checked the profile for anything that may be generic or out of date.";

  if (checks.length === 0) return null;

  return {
    summary,
    confidence,
    checks,
    toConfirm: stringArray(payload.toConfirm),
  };
}
