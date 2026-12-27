export const QUESTION_TYPES = [
  "mcq",
  "true_false",
  "fill_blank",
  "short_answer",
  "match",
] as const;

export type QuestionType = (typeof QUESTION_TYPES)[number];

export const QUESTION_TYPE_CHOICES = ["mixed", ...QUESTION_TYPES] as const;

export type QuestionTypeChoice = (typeof QUESTION_TYPE_CHOICES)[number];

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  mcq: "Multiple choice",
  true_false: "True or false",
  fill_blank: "Fill in the blank",
  short_answer: "Short answer",
  match: "Match the following",
};
