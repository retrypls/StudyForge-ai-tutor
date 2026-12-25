const DEFAULT_BASE_URL = "https://integrate.api.nvidia.com/v1";
const DEFAULT_MODEL = "qwen/qwen4-35b-a3b";
const REQUEST_TIMEOUT_MS = 120_000;

export interface ChatOptions {
  system?: string;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}

export function isLlmConfigured(): boolean {
  return Boolean(process.env.NVIDIA_API_KEY);
}

interface ChatResponse {
  choices?: { message?: { content?: string | null } }[];
  error?: { message?: string };
}

function stripCodeFence(value: string): string {
  const trimmed = value.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return (fenced ? fenced[1] : trimmed).trim();
}

function parseJsonContent<T>(content: string): T | null {
  const cleaned = stripCodeFence(content);
  const candidates = [cleaned];
  const objectStart = cleaned.indexOf("{");
  const objectEnd = cleaned.lastIndexOf("}");
  if (objectStart !== -1 && objectEnd > objectStart) {
    candidates.push(cleaned.slice(objectStart, objectEnd + 1));
  }
  const arrayStart = cleaned.indexOf("[");
  const arrayEnd = cleaned.lastIndexOf("]");
  if (arrayStart !== -1 && arrayEnd > arrayStart) {
    candidates.push(cleaned.slice(arrayStart, arrayEnd + 1));
  }
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate) as T;
    } catch {
      continue;
    }
  }
  return null;
}

/**
 * Calls an OpenAI-compatible chat completion endpoint hosted on NVIDIA NIM.
 * Returns the parsed JSON payload, or null when the model is unavailable or
 * produced something that is not valid JSON.
 */
export async function chatJSON<T>(
  userPrompt: string,
  options: ChatOptions = {},
): Promise<T | null> {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) return null;

  const baseUrl = (process.env.NVIDIA_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/$/, "");
  const model = process.env.NVIDIA_MODEL ?? DEFAULT_MODEL;

  const body = {
    model,
    messages: [
      ...(options.system ? [{ role: "system", content: options.system }] : []),
      { role: "user", content: userPrompt },
    ],
    temperature: options.temperature ?? 0.3,
    max_tokens: options.maxTokens ?? 4096,
    response_format: { type: "json_object" },
    // Qwen and several NIM reasoning models otherwise spend the whole token
    // budget on hidden reasoning and return empty content.
    chat_template_kwargs: { enable_thinking: false },
  };

  async function request(stage: 0 | 1 | 2): Promise<string | null> {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      options.timeoutMs ?? REQUEST_TIMEOUT_MS,
    );
    try {
      const payload: Record<string, unknown> = { ...body };
      if (stage >= 1) delete payload.response_format;
      if (stage >= 2) delete payload.chat_template_kwargs;
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      if (!response.ok) {
        if (process.env.AI_DEBUG) {
          const detail = await response.text().catch(() => "");
          console.warn(`[ai] ${response.status} from ${model}: ${detail.slice(0, 300)}`);
        }
        if (stage < 2 && (response.status === 400 || response.status === 422)) {
          return request((stage + 1) as 1 | 2);
        }
        return null;
      }
      const data = (await response.json()) as ChatResponse;
      const content = data.choices?.[0]?.message?.content ?? null;
      if (process.env.AI_DEBUG) {
        console.log(
          `[ai] model=${model} content=${content ? content.length : 0} chars`,
        );
        if (!content) console.warn("[ai] empty content response", JSON.stringify(data).slice(0, 300));
      }
      return content;
    } catch (error) {
      if (process.env.AI_DEBUG) {
        console.warn("[ai] request failed:", error instanceof Error ? error.message : error);
      }
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }

  const content = await request(0);
  if (!content) return null;
  return parseJsonContent<T>(content);
}
