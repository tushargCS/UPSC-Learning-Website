import "server-only";
import type { AiMcqDraft } from "@/lib/aiMcqValidation";
import {
  parseAiMcqJsonArray,
  parseAiMcqJsonArrayNoExplanation,
  parseExplanationJsonArray,
} from "@/lib/aiMcqValidation";
import { buildTestExplanationPrompt, buildTestMcqPromptParts } from "@/lib/testMcqAiPrompt";
import type { AiTestGenerationInput } from "@/lib/testMcqAiTypes";
import { isHybridAiConfigured } from "@/services/hybridMcqAiProvider";

export { isHybridAiConfigured as isTestAiConfigured };

function groqApiKey(): string | null {
  const k = process.env.GROQ_API_KEY?.trim() ?? "";
  return k || null;
}

function geminiApiKey(): string | null {
  const k =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    "";
  return k || null;
}

async function callGroq(systemText: string, userText: string): Promise<string | null> {
  const apiKey = groqApiKey();
  if (!apiKey) return null;

  const model = process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile";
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
    console.error("[testMcqAiProvider] Groq HTTP", res.status);
    return null;
  }

  const body = (await res.json()) as {
    choices?: { message?: { content?: string | null } }[];
  };
  const text = body.choices?.[0]?.message?.content;
  return text && typeof text === "string" ? text : null;
}

async function callGemini(systemText: string, userText: string): Promise<string | null> {
  const apiKey = geminiApiKey();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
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
    console.error("[testMcqAiProvider] Gemini HTTP", res.status);
    return null;
  }

  const body = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = body.candidates?.[0]?.content?.parts?.[0]?.text;
  return text && typeof text === "string" ? text : null;
}

async function callLlm(systemText: string, userText: string): Promise<string | null> {
  if (groqApiKey()) return callGroq(systemText, userText);
  return callGemini(systemText, userText);
}

export async function generateTestMcqs(
  input: AiTestGenerationInput,
): Promise<AiMcqDraft[] | Omit<AiMcqDraft, "explanation">[]> {
  const { want, systemText, userText } = buildTestMcqPromptParts(input);
  const text = await callLlm(systemText, userText);
  if (!text) return [];

  if (input.includeExplanations) {
    return parseAiMcqJsonArray(text).slice(0, want);
  }
  return parseAiMcqJsonArrayNoExplanation(text).slice(0, want);
}

export async function generateTestExplanations(
  items: {
    prompt: string;
    options: [string, string, string, string];
    correctIndex: number;
    selectedIndex: number | null;
  }[],
): Promise<Map<number, string>> {
  if (items.length === 0) return new Map();

  const { systemText, userText } = buildTestExplanationPrompt(items);
  const text = await callLlm(systemText, userText);
  if (!text) return new Map();

  const parsed = parseExplanationJsonArray(text);
  const map = new Map<number, string>();
  for (const row of parsed) {
    map.set(row.index, row.explanation);
  }
  return map;
}
