export interface ExamInfo {
  id: string;
  name: string;
  organisation: string;
  sections: { name: string; weight: string }[];
  targetBand: string;
  weeklyHours: number;
  focusAreas: string[];
  testTypes: string[];
  documents: string[];
}

export const EXAMS: ExamInfo[] = [
  {
    id: "ielts",
    name: "IELTS Academic",
    organisation: "British Council, IDP and Cambridge",
    sections: [
      { name: "Listening", weight: "30 minutes, 40 questions" },
      { name: "Reading", weight: "60 minutes, 40 questions" },
      { name: "Writing", weight: "60 minutes, 2 tasks" },
      { name: "Speaking", weight: "11–14 minutes, 3 parts" },
    ],
    targetBand: "Band 7.0 or above for most university entry",
    weeklyHours: 8,
    focusAreas: [
      "Listening: section 3 and 4 for academic lectures",
      "Reading: matching and true/false/ not given questions",
      "Writing Task 2: a clear position with four linked paragraphs",
      "Speaking Part 2: one minute of structured preparation",
    ],
    testTypes: ["Listening", "Reading", "Writing", "Speaking"],
    documents: ["Passport", "IELTS result form", "Academic certificates"],
  },
  {
    id: "toefl",
    name: "TOEFL iBT",
    organisation: "Educational Testing Service",
    sections: [
      { name: "Reading", weight: "3 minutes per passage" },
      { name: "Listening", weight: "2 minutes per lecture" },
      { name: "Speaking", weight: "4 tasks, 6 tasks in the new format" },
      { name: "Writing", weight: "2 tasks" },
    ],
    targetBand: "90–100 for competitive admissions",
    weeklyHours: 8,
    focusAreas: [
      "Reading: paraphrase rather than matching exact words",
      "Listening: take notes on lecture structure",
      "Speaking: deliver an answer, not just a topic",
      "Writing: use a typed response with typed spelling check",
    ],
    testTypes: ["Reading", "Listening", "Speaking", "Writing"],
    documents: ["Passport", "TOEFL score report", "Academic records"],
  },
  {
    id: "sat",
    name: "SAT (Digital)",
    organisation: "College Board",
    sections: [
      { name: "Reading and Writing", weight: "Reading and Writing Section" },
      { name: "Math", weight: "Math Section" },
    ],
    targetBand: "1350+ for selective universities",
    weeklyHours: 6,
    focusAreas: [
      "Algebra: linear equations, systems, functions",
      "Data analysis: ratios, proportions, statistics",
      "Advanced math: quadratics, exponents",
      "Writing: the SAT essay rewards evidence and reasoning",
    ],
    testTypes: ["Reading", "Writing", "Math"],
    documents: ["Passport", "SAT score report", "School transcripts"],
  },
  {
    id: "gre",
    name: "GRE General Test",
    organisation: "Educational Testing Service",
    sections: [
      { name: "Quantitative Reasoning", weight: "20 questions, 35 minutes" },
      { name: "Verbal Reasoning", weight: "20 questions, 35 minutes" },
      { name: "Analytical Writing", weight: "2 tasks, 30 minutes" },
    ],
    targetBand: "310+ for many programs",
    weeklyHours: 6,
    focusAreas: [
      "Data interpretation and geometry",
      "Reading comprehension and argument analysis",
      "Issue essay: identify the claim and test two reasons",
      "Practice under timed conditions every week",
    ],
    testTypes: ["Quant", "Verbal", "Writing"],
    documents: ["Passport", "GRE score report", "Academic transcripts"],
  },
  {
    id: "gmat",
    name: "GMAT Focus",
    organisation: "Graduate Management Admission Test",
    sections: [
      { name: "Quantitative", weight: "21 questions, 45 minutes" },
      { name: "Verbal", weight: "21 questions, 45 minutes" },
      { name: "Data Insights", weight: "20 questions, 45 minutes" },
    ],
    targetBand: "700+ for competitive business schools",
    weeklyHours: 9,
    focusAreas: [
      "Problem solving: rate, work and ratio problems",
      "Critical reasoning: strengthen and weaken arguments",
      "Data insights: multi-source analysis",
      "Sentence correction and reading comprehension",
    ],
    testTypes: ["Quant", "Verbal", "Data Insights"],
    documents: ["Passport", "GMAT score report", "Academic transcripts"],
  },
];

export interface StudyPlan {
  exam: ExamInfo;
  weeks: number;
  weeklyHours: number;
  startDate: string;
  examDate: string;
  weeks_plan: {
    week: number;
    focus: string;
    tasks: string[];
    milestone: string;
  }[];
}

export function buildStudyPlan(
  examId: string,
  examDate: string,
  currentBand: string,
): StudyPlan | null {
  const exam = EXAMS.find((item) => item.id === examId);
  if (!exam) return null;

  const start = new Date();
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(examDate.trim());
  if (!dateMatch) return null;
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const end = new Date(year, month - 1, day, 23, 59, 59, 999);
  if (
    end.getFullYear() !== year ||
    end.getMonth() !== month - 1 ||
    end.getDate() !== day ||
    end.getTime() <= start.getTime()
  ) {
    return null;
  }
  const diffWeeks = Math.max(
    1,
    Math.min(16, Math.round((end.getTime() - start.getTime()) / (7 * 86400000))),
  );

  const band = currentBand.trim();
  const stages = [
    { focus: "Diagnose and build the base", milestone: "Baseline score recorded" },
    { focus: "Core skills with timed drills", milestone: "Two timed sections per week" },
    { focus: "Section mastery and error review", milestone: "Error log under 10% repeated errors" },
    { focus: "Full mock tests under exam conditions", milestone: "Three full mocks completed" },
    { focus: "Final polish and pacing", milestone: "Target band reached in two mocks" },
  ];

  const weeks_plan = Array.from({ length: diffWeeks }, (_, index) => {
    const stage = stages[Math.min(stages.length - 1, Math.floor((index / diffWeeks) * stages.length))];
    const area = exam.focusAreas[index % exam.focusAreas.length];
    const secondArea = exam.focusAreas[(index + 1) % exam.focusAreas.length];
    const hours = exam.weeklyHours;
    return {
      week: index + 1,
      focus: stage.focus,
      tasks: [
        `Study ${hours} focused hours this week (${exam.name} pace)`,
        index === 0 && band
          ? `Start from your current level (${band}) and set a target above it`
          : `Work through ${area}`,
        `Practise ${secondArea.toLowerCase()} with a review of every error`,
        index % 2 === 0
          ? "Sit one timed practice test"
          : "Sit one full mock test in exam conditions",
        "Update your error log and re-read the three weakest areas",
      ],
      milestone: stage.milestone,
    };
  });

  return {
    exam,
    weeks: diffWeeks,
    weeklyHours: exam.weeklyHours,
    startDate: localIsoDate(start),
    examDate,
    weeks_plan,
  };
}

function localIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function examById(id: string): ExamInfo | undefined {
  return EXAMS.find((exam) => exam.id === id);
}
