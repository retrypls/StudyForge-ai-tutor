export type Difficulty = "easy" | "medium" | "hard";
export type QuestionType =
  | "mcq"
  | "true_false"
  | "fill_blank"
  | "short_answer"
  | "match";

export interface GeneratedQuestion {
  type: QuestionType;
  prompt: string;
  options: string[];
  answer: Record<string, unknown>;
  explanation: string;
  hint: string;
}

const STOP_WORDS = new Set([
  "the","a","an","and","or","but","if","then","than","that","this","these","those","is","are","was","were","be","been","being","it","its","as","at","by","for","from","in","into","of","on","onto","or","over","to","with","without","which","who","whom","whose","what","when","where","why","how","also","such","their","there","they","them","he","she","his","her","we","our","you","your","not","no","so","very","can","could","will","would","shall","should","may","might","must","do","does","did","done","have","has","had","been","being","am","are","both","each","more","most","other","some","any","all","because","while","after","before","during","between","under","above","up","down","out","off","again","further","once","here","same","too","only","own","just","one","two","new","old","use","used","using","make","makes","made","get","gets","many","much","however","therefore","thus","hence","within","upon","per","via","among","along","across","toward","towards","since","although","though","whether","either","neither","both","part","parts","case","cases","example","examples","etc","like","well","since","often","usually","always","never","sometimes","often","per","eg","ie","via","first","second","third","finally","thus","hence","given","following","above","below","among","through","despite","toward",
]);

function words(sentence: string): string[] {
  return sentence
    .replace(/[^A-Za-z0-9%.\-\s()]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function splitSentences(text: string): string[] {
  return text
    .split(/\n{2,}|\n/)
    .flatMap((block) =>
      block
        // OCR and PDF text often run sentences together without a space.
        .replace(/([.!?;:])(?=[A-Z0-9])/g, "$1 ")
        .split(/(?<=[.!?;:])\s+(?=[A-Z0-9"'(])/),
    )
    .flatMap((sentence) => {
      const clean = sentence.replace(/\s+/g, " ").trim();
      if (clean.length <= 320) return [clean];
      // Break a very long block into sentence-sized chunks.
      const parts = clean.split(/(?<=[.!?;:])\s*/).filter(Boolean);
      if (parts.length <= 1) {
        const words = clean.split(" ");
        const chunks: string[] = [];
        for (let i = 0; i < words.length; i += 40) {
          chunks.push(words.slice(i, i + 40).join(" "));
        }
        return chunks;
      }
      return parts;
    })
    .filter((s) => s.length >= 45 && s.length <= 320 && /[A-Za-z]{4,}/.test(s))
    .filter((s) => {
      const w = words(s);
      if (w.length < 8) return false;
      const content = w.filter((x) => !STOP_WORDS.has(x.toLowerCase()));
      return content.length >= 4;
    });
}

function isContentWord(word: string): boolean {
  const w = word.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (w.length < 4) return false;
  if (STOP_WORDS.has(w)) return false;
  if (/^\d+$/.test(w)) return false;
  return true;
}

function titleCaseMatch(sentence: string): string | null {
  const match = sentence.match(/^([^,\n]{2,60}?)\s+(?:is|are)\s+(?:called|known as|defined as|referred to as)\s+(.{3,140})/i);
  return match ? match[1].trim() : null;
}

function isDefinition(sentence: string): { term: string; meaning: string } | null {
  const called = sentence.match(/^(.{2,60}?)\s+(?:is|are)\s+(?:called|known as|defined as|referred to as)\s+(.{3,160})/i);
  if (called) return { term: called[1].trim(), meaning: called[2].trim() };

  const plain = sentence.match(/^(.{2,60}?)\s+(?:is|are)\s+(?:the|a|an)\s+(.{3,160})/i);
  if (plain) return { term: plain[1].trim(), meaning: plain[2].trim() };

  const refers = sentence.match(/^(.{2,60}?)\s+(?:refers to|means|denotes)\s+(.{3,160})/i);
  if (refers) return { term: refers[1].trim(), meaning: refers[2].trim() };

  return null;
}

function salientTerms(text: string): string[] {
  const terms = new Set<string>();

  for (const m of text.matchAll(/\b\d+(?:\.\d+)?(?:\s?(?:%|°C|kg|km|cm|mm|ms|N|J|W|V|A|g|mL|L|m|s))?\b/g)) {
    const value = m[0].trim();
    if (value.length > 1) terms.add(value);
  }

  for (const m of text.matchAll(/"([^"]{3,60})"|'([^']{3,60})'/g)) {
    const value = (m[1] ?? m[2] ?? "").trim();
    if (value) terms.add(value);
  }

  for (const m of text.matchAll(
    /\b([A-Z][a-zA-Z]{3,}(?:\s+[A-Z][a-zA-Z]{3,})?)\b/g,
  )) {
    const value = m[1].trim();
    if (value.length >= 4) terms.add(value);
  }

  for (const m of text.matchAll(
    /\b([a-zA-Z]{6,}(?:tion|sion|ment|ness|ity|ology|ism|ics|graphy|ance|ence|ide|oid))\b/g,
  )) {
    const value = m[1].trim();
    if (isContentWord(value)) terms.add(value);
  }

  return [...terms].filter((t) => t.length >= 2);
}

function isNumericTerm(value: string): boolean {
  return /^[0-9]/.test(value.trim());
}

function pickTarget(terms: string[]): string | undefined {
  const word = terms.find(
    (term) => !isNumericTerm(term) && /[A-Za-z]{4,}/.test(term),
  );
  return word ?? terms[0];
}

function pickDistractors(
  correct: string,
  pool: string[],
  count: number,
): string[] {
  const normalized = (v: string) => v.toLowerCase().trim();
  const seen = new Set([normalized(correct)]);
  const out: string[] = [];
  for (const candidate of pool) {
    const key = normalized(candidate);
    if (seen.has(key) || candidate.length < 2) continue;
    seen.add(key);
    out.push(candidate);
    if (out.length === count) break;
  }
  return out;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function truncate(text: string, max = 120): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

interface Candidate {
  weight: Record<Difficulty, number>;
  build: () => GeneratedQuestion;
}

function leadingHint(sentence: string): string {
  const w = words(sentence).slice(0, 7).join(" ");
  return `Look at the start of the line: "${w} …".`;
}

export function generateWorksheet(
  text: string,
  options: {
    count: number;
    difficulty: Difficulty;
    subject?: string;
  },
): GeneratedQuestion[] {
  const { count, difficulty } = options;
  const sentences = splitSentences(text);
  const terms = salientTerms(text);

  if (sentences.length === 0) return [];

  const definitions = sentences
    .map((sentence) => ({ sentence, definition: isDefinition(sentence) }))
    .filter((entry) => entry.definition !== null) as {
    sentence: string;
    definition: { term: string; meaning: string };
  }[];

  const candidates: Candidate[] = [];

  // Definition based MCQ
  for (const entry of definitions) {
    const { term, meaning } = entry.definition;
    candidates.push({
      weight: { easy: 5, medium: 4, hard: 2 },
      build: () => {
        const others = definitions
          .filter((d) => d.definition.term.toLowerCase() !== term.toLowerCase())
          .map((d) => d.definition.meaning);
        const distractors = pickDistractors(meaning, others, 3);
        if (distractors.length < 3) throw new Error("not enough distractors");
        const options = shuffle([meaning, ...distractors]);
        return {
          type: "mcq",
          prompt: `According to the material, ${term} is:`,
          options,
          answer: { value: meaning },
          explanation: entry.sentence,
          hint: `The line about ${term} starts with "${words(entry.sentence).slice(0, 6).join(" ")} …".`,
        };
      },
    });
  }

  // Cloze MCQ
  for (const sentence of sentences) {
    const sentenceTerms = salientTerms(sentence);
    const target = pickTarget(sentenceTerms);
    if (!target) continue;
    candidates.push({
      weight: { easy: 2, medium: 4, hard: 4 },
      build: () => {
        const others = terms.filter(
          (t) =>
            t.toLowerCase() !== target.toLowerCase() &&
            isNumericTerm(t) === isNumericTerm(target),
        );
        const distractors = pickDistractors(target, others, 3);
        if (distractors.length < 3) throw new Error("not enough distractors");
        return {
          type: "mcq",
          prompt: `Choose the word that correctly completes this statement:\n"${sentence.replace(target, "_____")}"`,
          options: shuffle([target, ...distractors]),
          answer: { value: target },
          explanation: sentence,
          hint: leadingHint(sentence),
        };
      },
    });
  }

  // True / False
  for (const sentence of sentences) {
    candidates.push({
      weight: { easy: 4, medium: 4, hard: 3 },
      build: () => {
        const sentenceTerms = salientTerms(sentence);
        const target = pickTarget(sentenceTerms);
        const others = terms.filter(
          (t) =>
            t.toLowerCase() !== target?.toLowerCase() &&
            isNumericTerm(t) === isNumericTerm(target ?? ""),
        );
        if (!target || others.length === 0) throw new Error("no swap target");
        const swap = others[Math.floor(Math.random() * Math.min(6, others.length))];
        const makeFalse = difficulty !== "easy" && Math.random() < 0.5;
        const statement = makeFalse
          ? sentence.replace(target, swap)
          : sentence;
        return {
          type: "true_false",
          prompt: `True or False: ${truncate(statement, 260)}`,
          options: ["True", "False"],
          answer: { value: makeFalse ? "False" : "True" },
          explanation: makeFalse
            ? `The material says: ${sentence}`
            : `This line appears in the material: ${sentence}`,
          hint: `Recall the key word of this line: "${target}".`,
        };
      },
    });
  }

  // Fill in the blank
  for (const sentence of sentences) {
    const sentenceTerms = salientTerms(sentence);
    const target = pickTarget(sentenceTerms);
    if (!target) continue;
    candidates.push({
      weight: { easy: 3, medium: 4, hard: 4 },
      build: () => ({
        type: "fill_blank",
        prompt: `Fill in the blank:\n"${sentence.replace(target, "_____")}"`,
        options: [],
        answer: { value: target },
        explanation: sentence,
        hint: leadingHint(sentence),
      }),
    });
  }

  // Short answer from definition
  for (const entry of definitions) {
    const { term, meaning } = entry.definition;
    candidates.push({
      weight: { easy: 2, medium: 3, hard: 4 },
      build: () => ({
        type: "short_answer",
        prompt: `Name the term used for: "${truncate(meaning, 160)}"`,
        options: [],
        answer: { value: term, keywords: [term] },
        explanation: entry.sentence,
        hint: `It is a ${term.split(" ").length > 1 ? "term" : "single word"} from the material.`,
      }),
    });
  }

  // Match the following
  for (let i = 0; i + 3 < definitions.length; i++) {
    const group = definitions.slice(i, i + 4);
    candidates.push({
      weight: { easy: 1, medium: 3, hard: 4 },
      build: () => {
        const pairs = group.map((entry) => ({
          left: entry.definition.term,
          right: truncate(entry.definition.meaning, 70),
        }));
        return {
          type: "match",
          prompt: "Match each term on the left with its correct meaning on the right.",
          options: pairs.map((p) => p.left),
          answer: {
            pairs: Object.fromEntries(pairs.map((p) => [p.left, p.right])),
            rightOptions: shuffle(pairs.map((p) => p.right)),
          },
          explanation: group.map((g) => g.sentence).join(" "),
          hint: "Re-read the lines where each term is defined.",
        };
      },
    });
  }

  const byWeight = candidates
    .map((candidate) => ({ candidate, weight: candidate.weight[difficulty] }))
    .filter((entry) => entry.weight > 0)
    .sort((a, b) => b.weight - a.weight);

  const built: GeneratedQuestion[] = [];
  const seenPrompts = new Set<string>();

  // Build a pool of questions first, then mix the question types so one
  // worksheet is not made up of a single type.
  const pool: { question: GeneratedQuestion; weight: number }[] = [];
  for (const entry of byWeight) {
    if (pool.length >= count * 6) break;
    try {
      const question = entry.candidate.build();
      const key = `${question.type}:${question.prompt}`.toLowerCase();
      if (seenPrompts.has(key)) continue;
      seenPrompts.add(key);
      pool.push({ question, weight: entry.weight });
    } catch {
      continue;
    }
  }

  for (const candidate of candidates) {
    if (pool.length >= count * 6) break;
    try {
      const question = candidate.build();
      const key = `${question.type}:${question.prompt}`.toLowerCase();
      if (seenPrompts.has(key)) continue;
      seenPrompts.add(key);
      pool.push({ question, weight: 1 });
    } catch {
      continue;
    }
  }

  const groups = new Map<QuestionType, { question: GeneratedQuestion; weight: number }[]>();
  for (const entry of pool) {
    const group = groups.get(entry.question.type) ?? [];
    group.push(entry);
    groups.set(entry.question.type, group);
  }

  const orderedGroups = [...groups.entries()].sort(
    (a, b) =>
      Math.max(...b[1].map((entry) => entry.weight)) -
      Math.max(...a[1].map((entry) => entry.weight)),
  );

  let round = 0;
  while (built.length < count) {
    let added = false;
    for (const [, group] of orderedGroups) {
      const entry = group[round];
      if (!entry) continue;
      built.push(entry.question);
      added = true;
      if (built.length >= count) break;
    }
    if (!added) break;
    round += 1;
  }

  return shuffle(built)
    .slice(0, count)
    .map((question, index) => ({ ...question, position: index }));
}

export function countAvailable(text: string): number {
  const sentences = splitSentences(text);
  const terms = salientTerms(text);
  const definitions = sentences.filter((s) => isDefinition(s) !== null).length;
  return Math.max(sentences.length * 2 + definitions, terms.length);
}
