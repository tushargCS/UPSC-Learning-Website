import "server-only";
import { parseAiMcqJsonArray } from "@/lib/aiMcqValidation";
import type { AiMcqDraft } from "@/lib/aiMcqValidation";
import { buildHybridMcqPromptParts } from "@/lib/hybridMcqAiPrompt";
import type { AiHybridGenerationInput } from "@/lib/hybridMcqAiTypes";

export type { AiHybridGenerationInput } from "@/lib/hybridMcqAiTypes";

function geminiApiKey(): string | null {
  const k =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    "";
  return k || null;
}

/**
 * UPSC-style practice MCQs via Google Gemini (used when `GROQ_API_KEY` is not set).
 * Ephemeral only — callers must not persist rows without human review.
 */
export async function generateHybridMcqsWithGemini(
  input: AiHybridGenerationInput,
): Promise<AiMcqDraft[]> {
  const apiKey = geminiApiKey();
  if (!apiKey) return [];

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
  const { want, systemText, userText } = buildHybridMcqPromptParts(input);

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemText }] },
      contents: [{ role: "user", parts: [{ text: userText }] }],
      generationConfig: {
        temperature: 0.35,
        responseMimeType: "application/json",
        maxOutputTokens: 4096,
      },
    }),
  });

  if (!res.ok) {
    const t = await res.text().catch(() => "");
    console.error("[geminiQuestionGenerator] HTTP error", res.status, t.slice(0, 800));
    return [];
  }

  const body = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
    error?: { message?: string; code?: number };
  };

  if (body.error?.message) {
    console.error("[geminiQuestionGenerator] API error", body.error);
    return [];
  }

  const text = body.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text || typeof text !== "string") {
    console.error("[geminiQuestionGenerator] Empty candidates or missing text");
    return [];
  }

  const parsed = parseAiMcqJsonArray(text);
  return parsed.slice(0, want);
}
