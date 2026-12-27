export const SUBJECTS = [
  "Physics",
  "Mathematics",
  "Biology",
  "Chemistry",
  "English",
] as const;

export type Subject = (typeof SUBJECTS)[number];

const ALIASES: Record<string, Subject> = {
  physics: "Physics",
  math: "Mathematics",
  maths: "Mathematics",
  mathematics: "Mathematics",
  algebra: "Mathematics",
  geometry: "Mathematics",
  calculus: "Mathematics",
  biology: "Biology",
  botany: "Biology",
  zoology: "Biology",
  chemistry: "Chemistry",
  english: "English",
  "english literature": "English",
  "english language": "English",
  "english grammar": "English",
};

export function canonicalSubject(value: string): Subject | null {
  const key = value.trim().toLowerCase().replace(/\s+/g, " ");
  if ((SUBJECTS as readonly string[]).includes(key)) {
    return SUBJECTS.find((subject) => subject.toLowerCase() === key) ?? null;
  }
  return ALIASES[key] ?? null;
}

export function isKnownSubject(value: string): boolean {
  return canonicalSubject(value) !== null;
}
