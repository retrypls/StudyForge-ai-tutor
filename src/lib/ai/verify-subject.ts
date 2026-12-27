import {
  SUBJECTS,
  canonicalSubject,
  subjectsCompatible,
  type Subject,
} from "@/lib/subjects";
import { chatJSON, isLlmConfigured } from "./llm";

export interface SubjectVerification {
  matches: boolean;
  declared: Subject;
  detected: string;
  confidence: "high" | "medium" | "low";
  reason: string;
}

const UNKNOWN_LABEL = /^(other|unknown|none|not applicable|general|misc|miscellaneous)$/i;

/**
 * Asks the hosted model which school subject a piece of material is really
 * about. Returns null when the model is unavailable or gives nothing usable,
 * so callers can decide whether to let the upload through unchecked.
 */
export async function verifyMaterialSubject(
  text: string,
  declared: Subject,
): Promise<SubjectVerification | null> {
  if (!isLlmConfigured()) return null;

  const excerpt = text.replace(/\s+/g, " ").trim().slice(0, 6000);
  if (excerpt.length < 40) return null;

  const payload = await chatJSON<{
    subject?: unknown;
    confidence?: unknown;
    reason?: unknown;
  }>(
    `Classify the school subject of the study material below.

Choose exactly one subject from this list:
${SUBJECTS.join(", ")}

Base your answer on what the material mainly teaches, not on a stray word. If it truly does not fit any listed subject, answer "Other".

Return only JSON of the form:
{"subject": "<one subject from the list>", "confidence": "high" | "medium" | "low", "reason": "<one short sentence>"}

STUDY MATERIAL:
"""
${excerpt}
"""`,
    {
      system:
        "You classify school study material by subject. You reply with valid JSON only and never add commentary.",
      temperature: 0,
      maxTokens: 256,
      timeoutMs: 25_000,
    },
  );

  if (!payload || typeof payload !== "object") return null;

  const detectedRaw = String(payload.subject ?? "").trim();
  if (!detectedRaw) return null;

  const confidenceRaw = String(payload.confidence ?? "medium").toLowerCase();
  const confidence: SubjectVerification["confidence"] =
    confidenceRaw === "high" || confidenceRaw === "low" ? confidenceRaw : "medium";
  const reason =
    String(payload.reason ?? "").trim() ||
    `The material appears to be about ${detectedRaw}.`;

  if (UNKNOWN_LABEL.test(detectedRaw)) {
    return {
      matches: true,
      declared,
      detected: detectedRaw,
      confidence: "low",
      reason,
    };
  }

  const detected = canonicalSubject(detectedRaw);
  if (!detected) {
    return {
      matches: false,
      declared,
      detected: detectedRaw,
      confidence,
      reason,
    };
  }

  return {
    matches: subjectsCompatible(declared, detected),
    declared,
    detected,
    confidence,
    reason,
  };
}
