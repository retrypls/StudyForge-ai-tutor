import { findTopic, type Topic } from "./syllabus";
import { chatText, isLlmConfigured } from "./llm";

const DEFAULT_TUTOR_MODEL = "z-ai/glm-5.3-flash";
const TUTOR_TIMEOUT_MS = 180_000;

export interface TutorContext {
  message: string;
  grade?: number;
  board?: string;
  materials: { title: string; text: string }[];
  performance?: {
    worksheetsCompleted: number;
    averageScore: number;
    totalQuestions: number;
    recentTopics: string[];
  };
}

export interface TutorReply {
  text: string;
  sources: string[];
  followups: string[];
}

const STOP = new Set([
  "the","a","an","is","are","was","were","of","to","in","on","for","and","or","how","what","why","when","where","which","who","can","you","i","me","my","do","does","did","tell","explain","about","with","that","this","it","be","as","at","by","from","not","but","help","please",
]);

function keywords(message: string): string[] {
  return message
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s.length > 40 && s.length < 320);
}

function retrieve(message: string, materials: TutorContext["materials"]) {
  const query = new Set(keywords(message));
  if (query.size === 0) return [];

  const scored: { title: string; sentence: string; score: number }[] = [];
  for (const material of materials) {
    for (const sentence of splitSentences(material.text)) {
      const words = new Set(
        sentence
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .filter((w) => w.length > 3),
      );
      let score = 0;
      for (const term of query) if (words.has(term)) score += 1;
      if (score > 0) scored.push({ title: material.title, sentence, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .filter((entry) => entry.score >= 1);
}

function teachTopic(topic: Topic): string {
  const lines: string[] = [];
  lines.push(`**${topic.title}**`);
  lines.push(topic.summary);

  if (topic.formula) lines.push(`Key formula: ${topic.formula}`);

  lines.push("Key points:");
  for (const point of topic.keyPoints) lines.push(`- ${point}`);

  if (topic.example) lines.push(`Worked example: ${topic.example}`);

  lines.push(
    "Check yourself: write the definition of the idea in one line, then give one example that is not from the chapter.",
  );

  return lines.join("\n\n");
}

export function answerTutor(context: TutorContext): TutorReply {
  const message = context.message.trim();
  const lower = message.toLowerCase();
  const sources: string[] = [];
  const followups: string[] = [];

  const wantsReview =
    /\b(review|score|scores|practice|practises|practiced|performance|progress|weak|weakness|how did i do|my marks)\b/.test(
      lower,
    );

  if (wantsReview && context.performance) {
    const { worksheetsCompleted, averageScore, totalQuestions, recentTopics } =
      context.performance;
    const lines: string[] = [];
    lines.push("**Review of your practice**");
    lines.push(
      `You have completed ${worksheetsCompleted} worksheet${worksheetsCompleted === 1 ? "" : "s"} with ${totalQuestions} questions answered. Your average score is ${averageScore}%.`,
    );
    if (recentTopics.length) {
      lines.push(
        `Recently you worked on: ${recentTopics.join(", ")}. Revise those first — they are the most recent part of your syllabus.`,
      );
    }
    lines.push(
      averageScore >= 75
        ? "You are consistent. Move to the harder difficulty level and use test mode to check time management."
        : "Focus next on the question types you get wrong most, then retry the same worksheet in practice mode for hints.",
    );
    followups.push(
      "Which topic should I explain before your next worksheet?",
      "Make me a 10-question practice set on my weakest topic.",
    );
    return { text: lines.join("\n\n"), sources, followups };
  }

  const topic = findTopic(message, context.grade);
  const retrieved = retrieve(message, context.materials);

  if (retrieved.length >= 2 && (!topic || retrieved[0].score >= 2)) {
    const lines: string[] = [];
    lines.push(
      topic
        ? `Here is what the material and the syllabus say about **${topic.title}**.`
        : "Here is what your material says about this.",
    );
    lines.push("From your material:");
    for (const entry of retrieved) {
      lines.push(`- ${entry.sentence}`);
      if (!sources.includes(entry.title)) sources.push(entry.title);
    }
    if (topic) {
      lines.push(teachTopic(topic));
    } else {
      lines.push(
        "Read those lines once more and write the main idea in your own words. If it is not clear, ask me about the specific line.",
      );
    }
    followups.push(
      "Give me 5 practice questions on this.",
      "Explain this in a simpler way.",
    );
    return { text: lines.join("\n\n"), sources, followups };
  }

  if (topic) {
    return {
      text: teachTopic(topic),
      sources,
      followups: [
        "Give me 5 practice questions on this.",
        "Show me a worked example step by step.",
        "What are the common mistakes here?",
      ],
    };
  }

  const lines: string[] = [];
  lines.push("**Let us work through it step by step.**");
  lines.push(
    "I can help with: explaining a topic from the CBSE or ICSE syllabus, answering doubts from the material you uploaded, and reviewing the worksheets you have attempted.",
  );
  if (context.materials.length === 0) {
    lines.push(
      "You have not uploaded any material yet. Upload a PDF, document or presentation on the Worksheet page and I will answer directly from it.",
    );
  } else {
    lines.push(
      `I could not find a clear match for "${message.slice(0, 80)}" in your material. Try naming the chapter, topic or term — for example "explain the electron configuration" or "how do I solve a quadratic equation".`,
    );
  }
  lines.push(
    "If you tell me the topic, I will explain it, give a worked example and set you a short practice set.",
  );
  followups.push(
    "What should I revise today?",
    "Show me my recent practice scores.",
    "Teach me a topic from my grade.",
  );

  return { text: lines.join("\n\n"), sources, followups };
}

export async function answerTutorWithAi(
  context: TutorContext,
): Promise<TutorReply> {
  if (!isLlmConfigured()) return answerTutor(context);

  const message = context.message.trim();
  if (!message) return answerTutor(context);

  const materialExcerpts = context.materials.length
    ? context.materials
        .slice(0, 4)
        .map(
          (material, index) =>
            `[${index + 1}] ${material.title}\n${material.text.slice(0, 1800)}`,
        )
        .join("\n\n")
    : "No material has been uploaded yet.";

  const performance = context.performance
    ? `Worksheets completed: ${context.performance.worksheetsCompleted}. Average score: ${context.performance.averageScore}%. Recent topics: ${
        context.performance.recentTopics.length
          ? context.performance.recentTopics.join(", ")
          : "none"
      }.`
    : "No practice data yet.";

  const prompt = `Student: Grade ${context.grade ?? "not set"}, ${context.board ?? "CBSE"} board.
Practice so far: ${performance}

Uploaded material excerpts:
${materialExcerpts}

Student's question:
${message}`;

  const text = await chatText(prompt, {
    model: process.env.NVIDIA_TUTOR_MODEL ?? DEFAULT_TUTOR_MODEL,
    system:
      "You are StudyForge's AI tutor for Indian CBSE and ICSE school students in grades 8 to 12. Explain in clear, exam-ready Markdown with short paragraphs and bullet points. When the student asks about their uploaded material, answer from the provided excerpts and mention which material you used. If the material does not cover the question, teach from the CBSE/ICSE syllabus and say so. Keep the answer focused and age-appropriate, and end with one short check-yourself question.",
    temperature: 0.4,
    maxTokens: 1400,
    timeoutMs: TUTOR_TIMEOUT_MS,
  });

  if (!text) return answerTutor(context);

  const sources: string[] = [];
  for (const entry of retrieve(message, context.materials)) {
    if (!sources.includes(entry.title)) sources.push(entry.title);
  }

  return {
    text,
    sources: sources.slice(0, 4),
    followups: [
      "Give me 5 practice questions on this.",
      "Explain this in a simpler way.",
      "What are the common mistakes here?",
    ],
  };
}
