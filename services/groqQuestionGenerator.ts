import "server-only";
import { parseAiMcqJsonArray } from "@/lib/aiMcqValidation";
import type { AiMcqDraft } from "@/lib/aiMcqValidation";
import { buildHybridMcqPromptParts } from "@/lib/hybridMcqAiPrompt";
import type { AiHybridGenerationInput } from "@/lib/hybridMcqAiTypes";

function groqApiKey(): string | null {
  const k = process.env.GROQ_API_KEY?.trim() ?? "";
  return k || null;
}

/**
 * UPSC-style practice MCQs via Groq (OpenAI-compatible chat completions).
 * Ephemeral only — callers must not persist rows without human review.
 */
export async function generateHybridMcqsWithGroq(
  input: AiHybridGenerationInput,
): Promise<AiMcqDraft[]> {
  const apiKey = groqApiKey();
  if (!apiKey) return [];

  const model = process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile";
  const { want, systemText, userText } = buildHybridMcqPromptParts(input);

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemText },
        { role: "user", content: userText },
      ],
      temperature: 0.35,
      max_tokens: 4096,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const t = await res.text().catch(() => "");
    console.error("[groqQuestionGenerator] HTTP error", res.status, t.slice(0, 800));
    return [];
  }

  const body = (await res.json()) as {
    choices?: { message?: { content?: string | null }; finish_reason?: string }[];
    error?: { message?: string };
  };

  if (body.error?.message) {
    console.error("[groqQuestionGenerator] API error", body.error);
    return [];
  }

  const text = body.choices?.[0]?.message?.content;
  if (!text || typeof text !== "string") {
    console.error("[groqQuestionGenerator] Empty choices or missing content");
    return [];
  }

  const parsed = parseAiMcqJsonArray(text);
  return parsed.slice(0, want);
}
