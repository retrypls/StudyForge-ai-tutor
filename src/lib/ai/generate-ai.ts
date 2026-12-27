import { z } from "zod";
import {
  extractProse,
  generateWorksheet,
  type Difficulty,
  type GeneratedQuestion,
} from "./generate";
import {
  QUESTION_TYPES,
  QUESTION_TYPE_LABELS,
  type QuestionType,
  type QuestionTypeChoice,
} from "@/lib/question-types";
import { chatJSON, isLlmConfigured } from "./llm";

const TYPE_RULES: Record<QuestionType, string> = {
  mcq: '- mcq: exactly 4 options, only one correct, plausible distractors. answer = {"value": "<exact text of correct option>"}.',
  true_false:
    '- true_false: options ["True", "False"], answer = {"value": "True"} or {"value": "False"}. Include both true and false statements.',
  fill_blank:
    '- fill_blank: the prompt must contain exactly one "_____". answer = {"value": "<exact missing word or phrase>", "alternatives": ["<other correct wordings or synonyms>"]}, options []. List in "alternatives" every other wording a student could reasonably give that means the same thing (synonyms, singular/plural, abbreviations, reordered phrases). Only include answers that are genuinely correct; leave the list empty if there is no good alternative.',
  short_answer:
    '- short_answer: answerable in 1 to 3 words. answer = {"value": "<answer>", "keywords": ["<key term>"], "alternatives": ["<other acceptable wordings or synonyms>"]}. List in "alternatives" every other wording a student could reasonably give that means the same thing (synonyms, singular/plural, abbreviations, reordered phrases). Only include answers that are genuinely correct; leave the list empty if there is no good alternative.',
  match:
    '- match: exactly 4 pairs. options = the 4 left-hand terms. answer = {"pairs": {"<left>": "<right>"}, "rightOptions": [<4 right-hand meanings in shuffled order>]}.',
};

const rawQuestionSchema = z.object({
  type: z.string(),
  prompt: z.string().nullish(),
  question: z.string().nullish(),
  options: z.array(z.string()).nullish(),
  answer: z.unknown().nullish(),
  explanation: z.string().nullish(),
  hint: z.string().nullish(),
});

const rawPayloadSchema = z.object({
  questions: z.array(rawQuestionSchema),
});

type RawQuestion = z.infer<typeof rawQuestionSchema>;

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function clean(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function asString(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "True" : "False";
  return null;
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    const text = asString(item);
    if (!text) continue;
    const cleaned = clean(text);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out;
}

function alternativesFrom(record: Record<string, unknown> | null): string[] {
  if (!record) return [];
  return stringList(
    record.alternatives ??
      record.accept ??
      record.accepted ??
      record.acceptedAnswers ??
      record.otherAnswers ??
      record.synonyms ??
      record.variants,
  );
}

function optionAnswer(answer: unknown, options: string[]): string | null {
  if (Array.isArray(options) && answer && typeof answer === "object") {
    const record = answer as Record<string, unknown>;
    const direct =
      asString(record.value) ??
      asString(record.answer) ??
      asString(record.correctAnswer) ??
      asString(record.correct);
    if (direct) return matchOption(direct, options);
    const index = record.index ?? record.correctIndex;
    if (typeof index === "number" && options[index] !== undefined) {
      return options[index];
    }
  }
  const direct = asString(answer);
  return direct ? matchOption(direct, options) : null;
}

function matchOption(value: string, options: string[]): string {
  const trimmed = value.trim();
  if (options.includes(trimmed)) return trimmed;
  const lower = trimmed.toLowerCase();
  const exact = options.find((option) => option.toLowerCase() === lower);
  if (exact) return exact;
  const letter = trimmed.match(/^([a-d])(?:[).:\s]|$)/i);
  if (letter) {
    const index = letter[1].toLowerCase().charCodeAt(0) - 97;
    if (options[index]) return options[index];
  }
  const numeric = Number(trimmed);
  if (Number.isInteger(numeric) && options[numeric - 1]) return options[numeric - 1];
  return trimmed;
}

function uniqueOptions(options: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const option of options) {
    const value = clean(option).replace(/^\(?[A-Da-d][).\]:-]\s+/, "");
    if (!value) continue;
    const key = value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(value);
  }
  return out;
}

function normalizeQuestion(raw: RawQuestion): GeneratedQuestion | null {
  const type = raw.type.trim().toLowerCase().replace(/[\s-]+/g, "_") as QuestionType;
  if (!QUESTION_TYPES.includes(type as (typeof QUESTION_TYPES)[number])) return null;

  const prompt = clean(raw.prompt ?? raw.question ?? "");
  if (prompt.length < 8) return null;
  const explanation = clean(raw.explanation ?? "") || "See the source material.";
  const hint = clean(raw.hint ?? "") || "Re-read the part of the material this comes from.";

  if (type === "mcq") {
    const options = uniqueOptions(raw.options ?? []);
    if (options.length < 3) return null;
    const correct = optionAnswer(raw.answer, options);
    if (!correct) return null;
    const exact = options.find(
      (option) => option.toLowerCase() === correct.toLowerCase(),
    );
    if (!exact) return null;
    return {
      type,
      prompt,
      options,
      answer: { value: exact },
      explanation,
      hint,
    };
  }

  if (type === "true_false") {
    const rawValue = asString(
      typeof raw.answer === "object" && raw.answer !== null
        ? (raw.answer as Record<string, unknown>).value
        : raw.answer,
    );
    if (!rawValue) return null;
    const normalized = rawValue.trim().toLowerCase();
    const isTrue = ["true", "t", "yes", "correct", "1"].includes(normalized);
    const isFalse = ["false", "f", "no", "incorrect", "0"].includes(normalized);
    if (!isTrue && !isFalse) return null;
    return {
      type,
      prompt: /true\s*or\s*false/i.test(prompt) ? prompt : `True or False: ${prompt}`,
      options: ["True", "False"],
      answer: { value: isTrue ? "True" : "False" },
      explanation,
      hint,
    };
  }

  if (type === "fill_blank") {
    if (!/_{2,}/.test(prompt)) return null;
    const record =
      typeof raw.answer === "object" && raw.answer !== null
        ? (raw.answer as Record<string, unknown>)
        : null;
    const value = asString(record?.value ?? raw.answer);
    if (!value || !value.trim()) return null;
    const cleanedValue = clean(value);
    const alternatives = alternativesFrom(record).filter(
      (alt) => alt.toLowerCase() !== cleanedValue.toLowerCase(),
    );
    return {
      type,
      prompt: prompt.replace(/_{2,}/g, "_____"),
      options: [],
      answer: {
        value: cleanedValue,
        ...(alternatives.length ? { alternatives } : {}),
      },
      explanation,
      hint,
    };
  }

  if (type === "short_answer") {
    const record =
      typeof raw.answer === "object" && raw.answer !== null
        ? (raw.answer as Record<string, unknown>)
        : null;
    const value = asString(record?.value ?? raw.answer);
    if (!value || !value.trim()) return null;
    const cleanedValue = clean(value);
    const keywordsRaw = record?.keywords;
    const keywords = Array.isArray(keywordsRaw)
      ? keywordsRaw.map(String).map(clean).filter(Boolean)
      : [];
    const alternatives = alternativesFrom(record).filter(
      (alt) => alt.toLowerCase() !== cleanedValue.toLowerCase(),
    );
    return {
      type,
      prompt,
      options: [],
      answer: {
        value: cleanedValue,
        keywords: keywords.length ? keywords : [cleanedValue],
        ...(alternatives.length ? { alternatives } : {}),
      },
      explanation,
      hint,
    };
  }

  // match
  const record =
    typeof raw.answer === "object" && raw.answer !== null
      ? (raw.answer as Record<string, unknown>)
      : null;
  let pairs: [string, string][] = [];
  if (record?.pairs && typeof record.pairs === "object" && !Array.isArray(record.pairs)) {
    pairs = Object.entries(record.pairs as Record<string, unknown>)
      .map(([left, right]) => [clean(left), clean(asString(right) ?? "")] as [string, string])
      .filter(([left, right]) => left && right);
  } else if (Array.isArray(record?.pairs)) {
    pairs = record.pairs
      .map((pair) => {
        if (!pair || typeof pair !== "object") return null;
        const entry = pair as Record<string, unknown>;
        const left = asString(entry.left) ?? asString(entry.term);
        const right = asString(entry.right) ?? asString(entry.meaning);
        return left && right ? ([clean(left), clean(right)] as [string, string]) : null;
      })
      .filter((pair): pair is [string, string] => pair !== null);
  }
  if (pairs.length < 3) return null;

  const lefts = pairs.map(([left]) => left);
  const rights = pairs.map(([, right]) => right);
  return {
    type: "match",
    prompt,
    options: lefts,
    answer: { pairs: Object.fromEntries(pairs), rightOptions: shuffle(rights) },
    explanation,
    hint,
  };
}

function buildPrompt(input: {
  material: string;
  want: number;
  difficulty: Difficulty;
  subject: string;
  questionType: QuestionTypeChoice;
  avoid: string[];
}): string {
  const { material, want, difficulty, subject, questionType, avoid } = input;
  const avoidBlock = avoid.length
    ? `\nAlready asked (do not repeat or closely paraphrase):\n${avoid.map((p) => `- ${p}`).join("\n")}\n`
    : "";
  const typeGuidance =
    questionType === "mixed"
      ? [
          `- Mix the allowed types: ${QUESTION_TYPES.join(", ")}.`,
          ...QUESTION_TYPES.map((type) => TYPE_RULES[type]),
        ].join("\n")
      : [
          `- Every question must have type "${questionType}" (${QUESTION_TYPE_LABELS[questionType]}). Do not use any other type.`,
          TYPE_RULES[questionType],
        ].join("\n");

  return `Create exactly ${want} ${difficulty}-level questions for a ${subject} worksheet.

Rules:
- Use only facts clearly supported by the STUDY MATERIAL.
- Ignore headings, bullet lists, UI labels, page furniture and any non-academic text.
- Never ask about the document itself (for example "what does this material say").
${typeGuidance}
- Every question needs "explanation" (one sentence citing the supporting fact) and "hint" (a nudge that does not reveal the answer).
- Avoid duplicate or overlapping questions.
- Difficulty: easy = recall, medium = understanding, hard = application and analysis.
${avoidBlock}
Return only valid JSON of the form {"questions": [ ... ]} with no markdown or commentary.

STUDY MATERIAL:
"""
${material}
"""`;
}

async function generateBatch(input: {
  material: string;
  want: number;
  difficulty: Difficulty;
  subject: string;
  questionType: QuestionTypeChoice;
  avoid: string[];
}): Promise<GeneratedQuestion[]> {
  const payload = await chatJSON<unknown>(buildPrompt(input), {
    system:
      "You are an exam setter for CBSE and ICSE students in grades 8 to 12. You write accurate, unambiguous questions using only the supplied study material. You never invent facts. You reply with valid JSON only.",
    temperature: 0.3,
    maxTokens: input.want > 12 ? 6144 : 4096,
  });
  if (!payload) return [];

  if (process.env.AI_DEBUG) {
    console.log("[ai] raw payload:", JSON.stringify(payload).slice(0, 900));
  }

  let rows: RawQuestion[] = [];
  const parsed = rawPayloadSchema.safeParse(payload);
  if (parsed.success) {
    rows = parsed.data.questions;
  } else if (Array.isArray(payload)) {
    for (const item of payload) {
      const single = rawQuestionSchema.safeParse(item);
      if (single.success) rows.push(single.data);
    }
  } else if (payload && typeof payload === "object") {
    const maybe = (payload as Record<string, unknown>).questions;
    if (Array.isArray(maybe)) {
      for (const item of maybe) {
        const single = rawQuestionSchema.safeParse(item);
        if (single.success) rows.push(single.data);
      }
    }
  }

  const out: GeneratedQuestion[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const question = normalizeQuestion(row);
    if (!question) continue;
    const key = `${question.type}:${question.prompt}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(question);
  }
  return out;
}

/**
 * Generates a worksheet with the hosted LLM when a key is configured.
 * Falls back to the offline engine if the API is unavailable or the model
 * returns nothing usable, and tops up with offline questions if the LLM
 * produced fewer than requested.
 */
export async function generateWorksheetWithAI(
  text: string,
  options: {
    count: number;
    difficulty: Difficulty;
    subject?: string;
    questionType?: QuestionTypeChoice;
  },
): Promise<GeneratedQuestion[]> {
  const subject = options.subject?.trim() || "General";
  const questionType = options.questionType ?? "mixed";
  const fallback = () => generateWorksheet(text, { ...options, questionType });

  if (!isLlmConfigured()) return fallback();

  const prose = extractProse(text);
  if (!prose) return [];

  const { count, difficulty } = options;
  const batchSize = Math.min(count, 20);
  const maxCalls = Math.min(Math.ceil(count / batchSize), 5);
  const material = prose.slice(0, 14_000);

  const collected: GeneratedQuestion[] = [];
  const seen = new Set<string>();

  for (let call = 0; call < maxCalls && collected.length < count; call++) {
    const want = Math.min(batchSize, count - collected.length);
    const avoid = collected.slice(-12).map((question) => question.prompt.slice(0, 100));
    const batch = await generateBatch({
      material,
      want,
      difficulty,
      subject,
      questionType,
      avoid,
    });
    if (batch.length === 0) break;

    let added = 0;
    for (const question of batch) {
      if (questionType !== "mixed" && question.type !== questionType) continue;
      const key = `${question.type}:${question.prompt}`
        .toLowerCase()
        .replace(/\s+/g, " ")
        .slice(0, 140);
      if (seen.has(key)) continue;
      seen.add(key);
      collected.push(question);
      added += 1;
      if (collected.length >= count) break;
    }
    if (added === 0) break;
  }

  if (collected.length === 0) return fallback();

  if (collected.length < count) {
    for (const question of fallback()) {
      const key = `${question.type}:${question.prompt}`
        .toLowerCase()
        .replace(/\s+/g, " ")
        .slice(0, 140);
      if (seen.has(key)) continue;
      seen.add(key);
      collected.push(question);
      if (collected.length >= count) break;
    }
  }

  return collected.slice(0, count);
}
