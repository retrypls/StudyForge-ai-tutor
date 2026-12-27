const DEFAULT_BASE_URL = "https://integrate.api.nvidia.com/v1";
const DEFAULT_MODEL = "qwen/qwen4-35b-a3b";
const REQUEST_TIMEOUT_MS = 120_000;

export interface ChatOptions {
  system?: string;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  model?: string;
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

function balancedSlice(content: string, start: number): string | null {
  const open = content[start];
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = start; index < content.length; index += 1) {
    const char = content[index];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === open) depth += 1;
    else if (char === close) {
      depth -= 1;
      if (depth === 0) return content.slice(start, index + 1);
    }
  }
  return null;
}

function parseJsonContent<T>(content: string): T | null {
  const cleaned = stripCodeFence(content);
  const candidates: string[] = [cleaned];

  // Balanced containers starting at the first opening bracket come first so a
  // JSON array wrapped in prose is not misread as its first object.
  const starts = [cleaned.indexOf("{"), cleaned.indexOf("[")]
    .filter((index) => index !== -1)
    .sort((a, b) => a - b);
  for (const start of starts) {
    const balanced = balancedSlice(cleaned, start);
    if (balanced) candidates.push(balanced);
  }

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

async function callModel(
  userPrompt: string,
  options: ChatOptions,
  jsonMode: boolean,
): Promise<string | null> {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) return null;

  const baseUrl = (process.env.NVIDIA_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/$/, "");
  const model = options.model ?? process.env.NVIDIA_MODEL ?? DEFAULT_MODEL;

  const body: Record<string, unknown> = {
    model,
    messages: [
      ...(options.system ? [{ role: "system", content: options.system }] : []),
      { role: "user", content: userPrompt },
    ],
    temperature: options.temperature ?? 0.3,
    max_tokens: options.maxTokens ?? 4096,
    // Several NIM reasoning models otherwise spend the whole token budget on
    // hidden reasoning and return empty content.
    chat_template_kwargs: { enable_thinking: false },
  };
  if (jsonMode) body.response_format = { type: "json_object" };

  const attempts = jsonMode
    ? [
        { dropFormat: false, dropTemplate: false },
        { dropFormat: true, dropTemplate: false },
        { dropFormat: true, dropTemplate: true },
      ]
    : [
        { dropFormat: false, dropTemplate: false },
        { dropFormat: false, dropTemplate: true },
      ];

  for (let index = 0; index < attempts.length; index += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      options.timeoutMs ?? REQUEST_TIMEOUT_MS,
    );
    try {
      const payload: Record<string, unknown> = { ...body };
      if (attempts[index].dropFormat) delete payload.response_format;
      if (attempts[index].dropTemplate) delete payload.chat_template_kwargs;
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
        if (
          index < attempts.length - 1 &&
          (response.status === 400 || response.status === 422)
        ) {
          continue;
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
  const content = await callModel(userPrompt, options, true);
  if (!content) return null;
  return parseJsonContent<T>(content);
}

/**
 * Calls an OpenAI-compatible chat completion endpoint hosted on NVIDIA NIM
 * and returns the reply as plain Markdown text, or null on failure.
 */
export async function chatText(
  userPrompt: string,
  options: ChatOptions = {},
): Promise<string | null> {
  const content = await callModel(userPrompt, options, false);
  if (!content) return null;
  const trimmed = content.trim();
  return trimmed || null;
}
