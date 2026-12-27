import type { QuestionType, QuestionTypeChoice } from "@/lib/question-types";

export { QUESTION_TYPES, type QuestionType } from "@/lib/question-types";

export type Difficulty = "easy" | "medium" | "hard";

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

// Common English verbs. Used to spot bullet/spec fragments such as
// "Helps them make a plan" or "Build worksheet from a material", which start
// with a bare verb and carry no subject — these are never good exam lines.
const VERBS = new Set([
  "absorb","absorbs","absorbed","add","adds","added","allow","allows","allowed",
  "appear","appears","appeared","apply","applies","applied","are","be","became",
  "become","becomes","begin","begins","began","break","breaks","broke","bring",
  "brings","brought","build","builds","built","call","calls","called","carry",
  "carries","carried","cause","causes","caused","change","changes","changed",
  "choose","chooses","chose","come","comes","came","compare","compares","compose",
  "composes","consist","consists","consisted","contain","contains","contained",
  "continue","continues","continued","convert","converts","converted","coach",
  "coaches","coached","create","creates","created","decrease","decreases",
  "decreased","define","defines","defined","depend","depends","depended",
  "describe","describes","described","determine","determines","determined",
  "develop","develops","developed","differ","differs","differed","divide",
  "divides","divided","do","does","did","emit","emits","emitted","enable",
  "enables","enabled","equal","equals","equaled","explain","explains",
  "explained","express","expresses","expressed","find","finds","found","flow",
  "flows","flowed","form","forms","formed","gain","gains","gained","generate",
  "generates","generated","get","gets","got","give","gives","gave","go","goes",
  "went","grow","grows","grew","happen","happens","happened","has","have","had",
  "help","helps","helped","hold","holds","held","identify","identifies",
  "identified","include","includes","included","increase","increases",
  "increased","indicate","indicates","indicated","involve","involves","involved",
  "is","keep","keeps","kept","know","knows","knew","lead","leads","led","learn",
  "learns","learned","let","lets","locate","locates","located","look","looks",
  "looked","make","makes","made","mean","means","meant","measure","measures",
  "measured","move","moves","moved","need","needs","needed","note","notes",
  "noted","occur","occurs","occurred","produce","produces","produced","provide",
  "provides","provided","reach","reaches","reached","reduce","reduces",
  "reduced","refer","refers","referred","reflect","reflects","reflected",
  "relate","relates","related","release","releases","released","remain",
  "remains","remained","remember","remembers","remembered","represent",
  "represents","represented","require","requires","required","result",
  "results","resulted","rotate","rotates","rotated","say","says","said","see",
  "sees","saw","seem","seems","seemed","select","selects","selected","show",
  "shows","showed","solve","solves","solved","start","starts","started",
  "state","states","stated","stay","stays","stayed","store","stores","stored",
  "study","studies","studied","take","takes","took","teach","teaches","taught",
  "tell","tells","told","tend","tends","tended","travel","travels","travelled",
  "turn","turns","turned","understand","understands","understood","use","uses",
  "used","vary","varies","varied","want","wants","wanted","work","works",
  "worked","write","writes","wrote","was","were","can","could","will","would",
  "shall","should","may","might","must",
]);

// "subject + verb" patterns that mark a declarative prose sentence.
const DECLARATIVE_VERBS =
  "is|are|was|were|has|have|had|can|could|will|would|should|may|might|must|" +
  "means|refers|includes|contains|consists|describes|explains|occurs|happens|" +
  "produces|causes|allows|enables|requires|involves|represents|provides|forms|" +
  "makes|absorbs|releases|converts|depends|equals|measures|determines|affects|" +
  "changes|moves|carries|uses|helps|shows|gives|teaches|remembers|builds|" +
  "creates|adds|selects|chooses|indicates|results|leads|increases|decreases|" +
  "remains|becomes|protects|stores|conducts|emits|reflects|travels|rotates";

const DECLARATIVE_RE = new RegExp(
  `[A-Za-z][\\w'-]*\\s+(?:${DECLARATIVE_VERBS})\\b`,
  "i",
);

// Lines that are headings, bullets, UI labels or diagrams rather than prose.
const NON_PROSE_RE =
  /(->|=>|→|←|•|▪|◦|‣|{|}|\||https?:\/\/|www\.|\b(?:click|tap|sign in|log in|log out|sign up)\b)/i;

function isProseSentence(sentence: string): boolean {
  if (NON_PROSE_RE.test(sentence)) return false;

  // Real prose ends with terminal punctuation; headings, UI labels and spec
  // bullets almost never do.
  if (!/[.!?;:]["')\]]?$/.test(sentence.trim())) return false;

  const tokens = words(sentence);
  if (tokens.length === 0) return false;

  // A sentence should not begin with a bare verb (imperative / fragment).
  const first = tokens[0].toLowerCase().replace(/[^a-z]/g, "");
  if (VERBS.has(first)) return false;

  // Require at least one subject–verb pair somewhere in the sentence.
  return DECLARATIVE_RE.test(sentence);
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
    })
    .filter(isProseSentence);
}

/**
 * Returns only the sentences that look like real study prose, so an LLM is
 * never asked to turn headings, bullets, UI labels or OCR noise into questions.
 */
export function extractProse(text: string, maxChars = 16_000): string {
  const sentences = splitSentences(text);
  let out = "";
  for (const sentence of sentences) {
    if (out.length + sentence.length + 1 > maxChars) break;
    out += (out ? " " : "") + sentence;
  }
  return out;
}

function isContentWord(word: string): boolean {  const w = word.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (w.length < 4) return false;
  if (STOP_WORDS.has(w)) return false;
  if (/^\d+$/.test(w)) return false;
  return true;
}

function titleCaseMatch(sentence: string): string | null {
  const match = sentence.match(/^([^,\n]{2,60}?)\s+(?:is|are)\s+(?:called|known as|defined as|referred to as)\s+(.{3,140})/i);
  return match ? match[1].trim() : null;
}

function cleanTerm(term: string): string {
  return term
    .replace(/^(?:the|a|an)\s+/i, "")
    .replace(/\s+(?:which|that|who)$/i, "")
    .trim();
}

function isDefinition(sentence: string): { term: string; meaning: string } | null {
  const called = sentence.match(/^(.{2,60}?)\s+(?:is|are)\s+(?:called|known as|defined as|referred to as)\s+(.{3,160})/i);
  if (called) return { term: cleanTerm(called[1]), meaning: called[2].trim() };

  const plain = sentence.match(/^(.{2,60}?)\s+(?:is|are)\s+(?:the|a|an)\s+(.{3,160})/i);
  if (plain) return { term: cleanTerm(plain[1]), meaning: plain[2].trim() };

  const refers = sentence.match(/^(.{2,60}?)\s+(?:refers to|means|denotes)\s+(.{3,160})/i);
  if (refers) return { term: cleanTerm(refers[1]), meaning: refers[2].trim() };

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

const FUNCTION_WORDS = new Set([
  "every","each","many","some","all","any","most","other","another","such",
  "both","several","few","none","also","then","thus","hence","however",
  "therefore","during","among","through","within","without","because","while",
  "after","before","between","under","above","first","second","third",
  "finally","the","this","these","those","that","there","their","they","them",
  "he","she","it","we","you","our","your","its","one","two","three","new",
  "process","number","example","figure","table","following","given","called",
  "known","used","uses","using","form","forms","type","types","part","parts",
]);

function inflections(term: string): string[] {
  const trimmed = term.trim();
  if (!/^[A-Za-z][A-Za-z-]*$/.test(trimmed)) return [];
  const lower = trimmed.toLowerCase();
  if (lower.includes("-")) return [];
  const out = new Set<string>();
  const add = (value: string) => {
    if (value.length > 2 && value.toLowerCase() !== lower) out.add(value);
  };

  if (lower.endsWith("ies") && lower.length > 4) {
    add(trimmed.slice(0, -3) + "y");
  } else if (lower.endsWith("y") && !/[aeiou]y$/.test(lower)) {
    add(trimmed.slice(0, -1) + "ies");
  } else if (/(?:s|x|z|ch|sh)es$/.test(lower)) {
    add(trimmed.slice(0, -2));
  } else if (
    lower.endsWith("s") &&
    !/(?:ss|us|is|as|os)$/.test(lower) &&
    !lower.endsWith("sis")
  ) {
    add(trimmed.slice(0, -1));
  } else if (/(?:s|x|z|ch|sh)$/.test(lower)) {
    add(trimmed + "es");
  } else if (!lower.endsWith("s")) {
    add(trimmed + "s");
  }
  return [...out];
}

function pickTarget(terms: string[]): string | undefined {
  const isGoodTerm = (term: string) => {
    if (isNumericTerm(term) || !/[A-Za-z]{4,}/.test(term)) return false;
    const lower = term.toLowerCase().replace(/[^a-z]/g, "");
    if (FUNCTION_WORDS.has(lower) || STOP_WORDS.has(lower)) return false;
    if (lower.endsWith("ly")) return false;
    return true;
  };
  return (
    terms.find(isGoodTerm) ??
    terms.find((term) => isNumericTerm(term) && term.length > 1)
  );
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
    questionType?: QuestionTypeChoice;
  },
): GeneratedQuestion[] {
  const { count, difficulty, questionType = "mixed" } = options;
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
      build: () => {
        const alternatives = inflections(target);
        return {
          type: "fill_blank",
          prompt: `Fill in the blank:\n"${sentence.replace(target, "_____")}"`,
          options: [],
          answer: {
            value: target,
            ...(alternatives.length ? { alternatives } : {}),
          },
          explanation: sentence,
          hint: leadingHint(sentence),
        };
      },
    });
  }

  // Short answer from definition
  for (const entry of definitions) {
    const { term, meaning } = entry.definition;
    candidates.push({
      weight: { easy: 2, medium: 3, hard: 4 },
      build: () => {
        const alternatives = inflections(term);
        return {
          type: "short_answer",
          prompt: `Name the term used for: "${truncate(meaning, 160)}"`,
          options: [],
          answer: {
            value: term,
            keywords: [term],
            ...(alternatives.length ? { alternatives } : {}),
          },
          explanation: entry.sentence,
          hint: `It is a ${term.split(" ").length > 1 ? "term" : "single word"} from the material.`,
        };
      },
    });
  }

  const seenTerms = new Set<string>();
  const seenMeanings = new Set<string>();
  const matchDefinitions = definitions.filter((entry) => {
    const term = entry.definition.term.toLowerCase();
    const meaning = entry.definition.meaning.toLowerCase();
    if (seenTerms.has(term) || seenMeanings.has(meaning)) return false;
    seenTerms.add(term);
    seenMeanings.add(meaning);
    return true;
  });

  // Match the following
  for (let i = 0; i + 3 < matchDefinitions.length; i++) {
    const group = matchDefinitions.slice(i, i + 4);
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
      if (questionType !== "mixed" && question.type !== questionType) continue;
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
      if (questionType !== "mixed" && question.type !== questionType) continue;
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
  if (sentences.length === 0) return 0;
  const definitions = sentences.filter((s) => isDefinition(s) !== null).length;
  return sentences.length * 2 + definitions;
}
