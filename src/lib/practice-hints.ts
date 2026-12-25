interface HintSource {
  type: string;
  answer: unknown;
  hint: string | null;
}

function firstLetter(value: string): string {
  const match = value.trim().match(/[A-Za-z0-9]/);
  return match ? match[0].toUpperCase() : "";
}

function wordCount(value: string): number {
  return value.split(/\s+/).filter(Boolean).length;
}

function secondHint(item: HintSource): string | null {
  const answer =
    item.answer && typeof item.answer === "object"
      ? (item.answer as Record<string, unknown>)
      : null;
  if (!answer) return null;

  if (item.type === "match") {
    const pairs = (answer.pairs ?? {}) as Record<string, string>;
    const [left, right] = Object.entries(pairs)[0] ?? [];
    if (!left || !right) return null;
    return `One correct pair is “${left}” — its meaning starts with “${firstLetter(right)}”.`;
  }

  const value = String(answer.value ?? "").trim();
  if (!value) return null;

  if (item.type === "true_false") {
    return "Check every detail in the statement against the material — a single wrong word makes it false.";
  }

  if (item.type === "mcq") {
    const words = wordCount(value);
    return `The correct option starts with “${firstLetter(value)}” and has ${words} word${
      words === 1 ? "" : "s"
    }.`;
  }

  if (item.type === "fill_blank") {
    const letters = value.replace(/[^A-Za-z0-9]/g, "").length;
    return `The missing word starts with “${firstLetter(value)}” and has about ${letters} letters.`;
  }

  const words = wordCount(value);
  return `The answer starts with “${firstLetter(value)}” and has ${words} word${
    words === 1 ? "" : "s"
  }.`;
}

/**
 * Up to two practice hints: the stored hint plus a stronger, answer-shaped
 * clue. Each hint used lowers the marks earned for that question.
 */
export function buildPracticeHints(item: HintSource): string[] {
  const hints: string[] = [];
  if (item.hint?.trim()) hints.push(item.hint.trim());
  const extra = secondHint(item);
  if (extra) hints.push(extra);
  return hints.slice(0, 2);
}
