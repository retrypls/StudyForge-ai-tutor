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

const MATCH_STOP_WORDS = new Set([
  "a", "an", "the", "of", "to", "in", "on", "at", "by", "for", "from", "with",
  "and", "or", "but", "is", "are", "was", "were", "be", "been", "being", "it",
  "its", "this", "that", "these", "those", "as", "into", "about", "called",
  "known", "term", "process", "which", "who", "what", "when", "where", "how",
]);

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stemWord(word: string): string {
  let w = word;
  if (w.length <= 3) return w;
  if (w.endsWith("ies") && w.length > 4) return `${w.slice(0, -3)}y`;
  if (w.endsWith("ves") && w.length > 4) return `${w.slice(0, -3)}f`;
  if (/(?:ses|xes|zes|ches|shes)$/.test(w) && w.length > 4) {
    return w.slice(0, -2);
  }
  if (w.endsWith("s") && !/(?:ss|us|is)$/.test(w)) w = w.slice(0, -1);
  if (w.endsWith("ing") && w.length > 5) {
    w = w.slice(0, -3);
    if (/([b-df-hj-np-tv-z])\1$/.test(w)) w = w.slice(0, -1);
  } else if (w.endsWith("ed") && w.length > 4) {
    w = w.slice(0, -2);
    if (/([b-df-hj-np-tv-z])\1$/.test(w)) w = w.slice(0, -1);
  } else if (w.endsWith("ly") && w.length > 5) {
    w = w.slice(0, -2);
  }
  return w;
}

function tokenize(value: string): string[] {
  return normalize(value).split(" ").filter(Boolean);
}

function tokenMatches(a: string, b: string): boolean {
  if (a === b) return true;
  const sa = stemWord(a);
  const sb = stemWord(b);
  return sa === sb;
}

function contentTokens(value: string): string[] {
  return tokenize(value).filter((word) => !MATCH_STOP_WORDS.has(word));
}

function closeEnough(given: string, expected: string): boolean {
  const g = normalize(given);
  const e = normalize(expected);
  if (!g || !e) return false;
  if (g === e) return true;

  const gContent = contentTokens(g);
  const eContent = contentTokens(e);
  if (eContent.length === 0) {
    const gTokens = tokenize(g);
    return tokenize(e).every((et) => gTokens.some((gt) => tokenMatches(gt, et)));
  }

  const matched = eContent.filter((et) =>
    gContent.some((gt) => tokenMatches(gt, et)),
  ).length;
  if (matched === eContent.length) return true;
  return matched / eContent.length >= 0.6;
}

function containsKeyword(given: string, keyword: string): boolean {
  const keywordTokens = contentTokens(keyword);
  if (keywordTokens.length === 0) return false;
  const givenTokens = contentTokens(given);
  return keywordTokens.every((kt) =>
    givenTokens.some((gt) => tokenMatches(gt, kt)),
  );
}

function acceptedVariants(
  answer: Record<string, unknown>,
  expected: string,
): string[] {
  const raw =
    answer.alternatives ??
    answer.accept ??
    answer.accepted ??
    answer.acceptedAnswers ??
    answer.otherAnswers ??
    answer.synonyms ??
    answer.variants;
  const variants = [expected];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === "string" && item.trim()) variants.push(item.trim());
    }
  }
  return variants;
}

function matchesAny(given: string, variants: string[]): boolean {
  return variants.some((variant) => closeEnough(given, variant));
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
    if (!normalize(given)) return false;
    if (matchesAny(given, acceptedVariants(answer, expected))) return true;
    if (keywords.length === 0) return false;
    return keywords.every((keyword) => containsKeyword(given, keyword));
  }

  return matchesAny(given, acceptedVariants(answer, expected));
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
