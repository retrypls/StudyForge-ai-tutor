import type { GeneratedQuestion } from "./generate";

export type UserAnswer = string | Record<string, string> | null | undefined;

export interface GradedAnswer {
  questionId: string;
  correct: boolean;
  expected: Record<string, unknown>;
  given: string | Record<string, string>;
  type: string;
  explanation: string;
  hint: string;
  marks?: number;
  maxMarks?: number;
  hintsUsed?: number;
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function closeEnough(given: string, expected: string): boolean {
  const g = normalize(given);
  const e = normalize(expected);
  if (!g) return false;
  if (g === e) return true;
  if (e.length > 3 && g.length > 3 && (g.includes(e) || e.includes(g))) return true;
  const gWords = new Set(g.split(" "));
  const eWords = e.split(" ").filter((w) => w.length > 2);
  if (eWords.length === 0) return false;
  const hits = eWords.filter((w) => gWords.has(w)).length;
  return hits / eWords.length >= 0.6;
}

export function expectedAnswerText(question: GeneratedQuestion): string {
  const answer = question.answer as Record<string, unknown>;
  if (question.type === "match") {
    const pairs = (answer.pairs ?? {}) as Record<string, string>;
    return Object.entries(pairs)
      .map(([left, right]) => `${left} → ${right}`)
      .join("; ");
  }
  return String(answer.value ?? "");
}

export function gradeAnswer(
  question: GeneratedQuestion,
  given: UserAnswer,
): boolean {
  const answer = question.answer as Record<string, unknown>;

  if (question.type === "match") {
    const pairs = (answer.pairs ?? {}) as Record<string, string>;
    if (!given || typeof given !== "object") return false;
    const submitted = given as Record<string, string>;
    const keys = Object.keys(pairs);
    if (keys.length === 0) return false;
    const correctKeys = keys.filter(
      (key) => normalize(submitted[key] ?? "") === normalize(pairs[key]),
    ).length;
    return correctKeys === keys.length;
  }

  const expected = String(answer.value ?? "");
  if (typeof given !== "string") return false;

  if (question.type === "true_false") {
    return normalize(given) === normalize(expected);
  }

  if (question.type === "short_answer") {
    const keywords = (answer.keywords as string[] | undefined) ?? [expected];
    const g = normalize(given);
    if (!g) return false;
    const hits = keywords.filter((keyword) =>
      normalize(given).includes(normalize(keyword)),
    ).length;
    if (hits === keywords.length) return true;
    return closeEnough(given, expected);
  }

  return closeEnough(given, expected);
}

export interface PerformanceReview {
  score: number;
  total: number;
  correct: number;
  percentage: number;
  byType: { type: string; correct: number; total: number }[];
  weakest: string | null;
  strongest: string | null;
  feedback: string;
}

export function buildReview(
  questions: { questionId: string; type: string }[],
  graded: GradedAnswer[],
): PerformanceReview {
  const correct = graded.filter((g) => g.correct).length;
  const score = graded.reduce(
    (sum, g) => sum + (g.marks ?? (g.correct ? (g.maxMarks ?? 2) : 0)),
    0,
  );
  const total = graded.reduce((sum, g) => sum + (g.maxMarks ?? 2), 0);
  const percentage =
    total === 0 ? 0 : Math.round((score / total) * 100);

  const typeMap = new Map<string, { correct: number; total: number }>();
  for (const question of questions) {
    const entry = typeMap.get(question.type) ?? { correct: 0, total: 0 };
    entry.total += 1;
    if (graded.find((g) => g.questionId === question.questionId)?.correct)
      entry.correct += 1;
    typeMap.set(question.type, entry);
  }

  const byType = [...typeMap.entries()].map(([type, entry]) => ({
    type,
    correct: entry.correct,
    total: entry.total,
  }));

  const sorted = [...byType].sort((a, b) => {
    const ra = a.total ? a.correct / a.total : 1;
    const rb = b.total ? b.correct / b.total : 1;
    return ra - rb;
  });

  const weakest = sorted.length && sorted[0].total > 0 ? sorted[0].type : null;
  const strongest =
    sorted.length > 1 && sorted[sorted.length - 1].total > 0
      ? sorted[sorted.length - 1].type
      : null;

  const TYPE_LABEL: Record<string, string> = {
    mcq: "multiple choice",
    true_false: "true or false",
    fill_blank: "fill in the blank",
    short_answer: "short answer",
    match: "matching",
  };

  let feedback: string;
  if (percentage >= 90)
    feedback = "Excellent work. Revisit only the questions you missed, then try a harder level.";
  else if (percentage >= 70)
    feedback = `Good base. Focus on ${TYPE_LABEL[weakest ?? "mcq"] ?? "the weaker question types"} next.`;
  else if (percentage >= 40)
    feedback = `You are halfway there. Work through ${TYPE_LABEL[weakest ?? "mcq"] ?? "the weaker types"} with the tutor, then retry this worksheet.`;
  else
    feedback = "Start with a practice run on easier level. The tutor can walk you through the material first.";

  return {
    score,
    total,
    correct,
    percentage,
    byType,
    weakest,
    strongest,
    feedback,
  };
}
