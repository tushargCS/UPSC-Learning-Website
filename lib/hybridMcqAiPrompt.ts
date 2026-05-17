import type { PracticeDifficultyParam } from "@/lib/practiceDifficulty";
import type { AiHybridGenerationInput } from "@/lib/hybridMcqAiTypes";

function difficultyToken(d: PracticeDifficultyParam): string {
  if (d === "easy") return "Level: easy (single-concept).";
  if (d === "medium") return "Level: medium (UPSC prelims-like distractors).";
  if (d === "hard") return "Level: hard (subtle but fair).";
  return "Level: mixed easy/medium/hard.";
}

/** Shared compact prompts for Groq / Gemini (fewer tokens). */
export function buildHybridMcqPromptParts(input: AiHybridGenerationInput): {
  want: number;
  systemText: string;
  userText: string;
} {
  const want = Math.min(20, Math.max(1, input.count));
  const scopeList = input.strictScopeLabels.map((s) => s.trim()).filter(Boolean);
  const scopeJoined = scopeList.join("; ");

  const strictRule =
    input.mode === "topic-wise"
      ? `Generate UPSC-level multiple choice questions STRICTLY from the following topics only: [${scopeJoined}]. Do NOT include questions outside these topics. No generic or unrelated questions.`
      : `Generate UPSC-level multiple choice questions STRICTLY from the following chapters only: [${scopeJoined}]. Do NOT include questions outside these chapters. No generic or unrelated questions.`;

  const bits: string[] = [
    `${input.subjectTitle} UPSC Prelims MCQs.`,
    strictRule,
    difficultyToken(input.difficulty),
  ];

  const systemText = [
    "UPSC MCQ writer. Reply with JSON only (no markdown).",
    'Schema: {"questions":[{"question":"str","options":["A","B","C","D"],"correctIndex":0,"explanation":"str"}]}',
    "Rules: 4 options; one correctIndex 0–3; no all/none-of-the-above.",
    "explanation: very short (1–2 lines max). State why the keyed option is correct—no long paragraphs.",
    "Every question must test content from the allowed scope only.",
  ].join(" ");

  const userText = `${bits.join(" ")}\nReturn exactly ${want} items in questions.`;

  return { want, systemText, userText };
}
