import "server-only";
import type { AiMcqDraft } from "@/lib/aiMcqValidation";
import type { AiHybridGenerationInput } from "@/lib/hybridMcqAiTypes";
import { generateHybridMcqsWithGemini } from "@/services/geminiQuestionGenerator";
import { generateHybridMcqsWithGroq } from "@/services/groqQuestionGenerator";

export type { AiHybridGenerationInput } from "@/lib/hybridMcqAiTypes";

export function isHybridAiConfigured(): boolean {
  return Boolean(
    process.env.GROQ_API_KEY?.trim() ||
      process.env.GEMINI_API_KEY?.trim() ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim(),
  );
}

/**
 * Uses Groq when `GROQ_API_KEY` is set; otherwise Google Gemini when a Gemini key is set.
 */
export async function generateHybridMcqs(input: AiHybridGenerationInput): Promise<AiMcqDraft[]> {
  if (process.env.GROQ_API_KEY?.trim()) {
    return generateHybridMcqsWithGroq(input);
  }
  return generateHybridMcqsWithGemini(input);
}
