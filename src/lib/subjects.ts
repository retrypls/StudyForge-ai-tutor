export const SUBJECTS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Science",
  "Environmental Studies",
  "Computer Science",
  "English",
  "Hindi",
  "History",
  "Geography",
  "Civics",
  "Economics",
  "Business Studies",
  "Accountancy",
  "Social Science",
  "General Knowledge",
] as const;

export type Subject = (typeof SUBJECTS)[number];

const ALIASES: Record<string, Subject> = {
  math: "Mathematics",
  maths: "Mathematics",
  mathematics: "Mathematics",
  algebra: "Mathematics",
  geometry: "Mathematics",
  calculus: "Mathematics",
  physics: "Physics",
  chemistry: "Chemistry",
  biology: "Biology",
  botany: "Biology",
  zoology: "Biology",
  science: "Science",
  "general science": "Science",
  "environmental studies": "Environmental Studies",
  "environmental science": "Environmental Studies",
  evs: "Environmental Studies",
  ecology: "Environmental Studies",
  "computer science": "Computer Science",
  "computer applications": "Computer Science",
  computers: "Computer Science",
  programming: "Computer Science",
  informatics: "Computer Science",
  english: "English",
  "english literature": "English",
  "english language": "English",
  "english grammar": "English",
  hindi: "Hindi",
  history: "History",
  geography: "Geography",
  civics: "Civics",
  "political science": "Civics",
  "civics and citizenship": "Civics",
  economics: "Economics",
  "business studies": "Business Studies",
  business: "Business Studies",
  commerce: "Business Studies",
  accountancy: "Accountancy",
  accounting: "Accountancy",
  accounts: "Accountancy",
  "social science": "Social Science",
  "social studies": "Social Science",
  sst: "Social Science",
  "general knowledge": "General Knowledge",
  gk: "General Knowledge",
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

const UMBRELLAS: Record<string, string[]> = {
  Science: ["Physics", "Chemistry", "Biology", "Environmental Studies"],
  "Social Science": ["History", "Geography", "Civics", "Economics"],
};

export function subjectsCompatible(declared: Subject, detected: Subject): boolean {
  if (declared === detected) return true;
  const declaredGroup = UMBRELLAS[declared];
  if (declaredGroup?.includes(detected)) return true;
  const detectedGroup = UMBRELLAS[detected];
  if (detectedGroup?.includes(declared)) return true;
  return false;
}
