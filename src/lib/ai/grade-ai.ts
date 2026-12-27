import { chatJSON, isLlmConfigured } from "./llm";

export interface AiGradeItem {
  id: string;
  prompt: string;
  expected: string;
  keywords: string[];
  alternatives: string[];
  explanation: string;
  studentAnswer: string;
}

interface AiGradeResponse {
  results?: { id?: unknown; correct?: unknown }[];
}

const BATCH_SIZE = 12;

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(String).map((item) => item.trim()).filter(Boolean);
}

export function buildAiGradeItem(
  item: {
    id: string;
    type: string;
    prompt: string;
    answer: Record<string, unknown>;
    explanation: string | null;
  },
  studentAnswer: string,
): AiGradeItem | null {
  if (item.type !== "short_answer") return null;
  const answer = item.answer ?? {};
  const expected = String(answer.value ?? "").trim();
  if (!studentAnswer.trim()) return null;
  return {
    id: item.id,
    prompt: item.prompt,
    expected,
    keywords: stringList(answer.keywords),
    alternatives: [
      ...stringList(answer.alternatives),
      ...stringList(answer.accepted),
    ],
    explanation: item.explanation?.trim() ?? "",
    studentAnswer: studentAnswer.trim(),
  };
}

async function gradeBatch(
  items: AiGradeItem[],
): Promise<Record<string, boolean>> {
  const prompt = `Grade each short answer generously. Students often use different words, extra detail, or describe a related process. Give credit if the answer shows even partial understanding or mentions a relevant product/idea connected to the question — do not require exact keywords.

Calibration examples:
1. Question: "Why do plants need sunlight?"
   Expected: "For photosynthesis"
   Student: "Plants use light to make glucose for energy."
   Verdict: correct = true (it names glucose/energy even though it does not say photosynthesis by name)
2. Question: "Why do plants need sunlight?"
   Expected: "For photosynthesis"
   Student: "Because the sky is blue."
   Verdict: correct = false (off-topic)

Now grade each item. Compare the student answer with the question, expected answer, accepted keywords and explanation. Set correct = true if the answer shows even partial understanding or contains a relevant correct fact that helps answer the question, even if the scientific process is described imprecisely or a related process is named. Set correct = false only if it is blank, off-topic, or has no correct relevant information.

Items:
${JSON.stringify(items, null, 2)}

Return JSON: {"results": [{"id": "<id>", "correct": true/false, "reason": "<short reason>"}]}`;

  const payload = await chatJSON<AiGradeResponse>(prompt, {
    system:
      "You are a lenient teacher grading short-answer questions for Indian CBSE/ICSE school students. Give credit for partial understanding and look for what the student got right. Accept answers that use different wording, extra detail, an imprecise term, or a related process when they connect to the question. Only mark an answer incorrect when it is blank, off-topic, or has no correct relevant information. Return only valid JSON.",
    temperature: 0,
    maxTokens: 1400,
    timeoutMs: 30_000,
  });

  const results = payload?.results;
  if (!Array.isArray(results)) return {};

  const verdicts: Record<string, boolean> = {};
  for (const row of results) {
    if (!row || typeof row.id !== "string") continue;
    const raw = row.correct;
    verdicts[row.id] =
      raw === true || String(raw).toLowerCase() === "true";
  }
  return verdicts;
}

async function gradeBatchWithRetry(
  items: AiGradeItem[],
): Promise<Record<string, boolean>> {
  const verdicts = await gradeBatch(items);
  const missing = items.filter(
    (item) => typeof verdicts[item.id] !== "boolean",
  );
  if (missing.length > 0) {
    const retry = await gradeBatch(missing);
    Object.assign(verdicts, retry);
  }
  return verdicts;
}

export async function gradeShortAnswersWithAi(
  items: AiGradeItem[],
): Promise<Record<string, boolean>> {
  if (!isLlmConfigured() || items.length === 0) return {};

  const batches: AiGradeItem[][] = [];
  for (let index = 0; index < items.length; index += BATCH_SIZE) {
    batches.push(items.slice(index, index + BATCH_SIZE));
  }

  const verdicts: Record<string, boolean> = {};
  let nextBatch = 0;
  const concurrency = Math.min(3, batches.length);

  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (nextBatch < batches.length) {
        const batch = batches[nextBatch];
        nextBatch += 1;
        try {
          const batchVerdicts = await gradeBatchWithRetry(batch);
          Object.assign(verdicts, batchVerdicts);
        } catch {
          // A failed batch stays ungraded so the caller can keep the
          // deterministic verdict instead of crashing the submission.
        }
      }
    }),
  );

  return verdicts;
}
