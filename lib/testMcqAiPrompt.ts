import type { AiTestGenerationInput } from "@/lib/testMcqAiTypes";

export function buildTestMcqPromptParts(input: AiTestGenerationInput): {
  want: number;
  systemText: string;
  userText: string;
} {
  const want = Math.min(15, Math.max(1, input.count));

  const schema = input.includeExplanations
    ? '{"questions":[{"question":"str","options":["A","B","C","D"],"correctIndex":0,"explanation":"str"}]}'
    : '{"questions":[{"question":"str","options":["A","B","C","D"],"correctIndex":0}]}';

  const explRule = input.includeExplanations
    ? "explanation: very short (1–2 lines). State why the keyed option is correct."
    : "Do NOT include explanation fields.";

  const systemText = [
    "UPSC Prelims MCQ writer for full-length mock tests. Reply with JSON only (no markdown).",
    `Schema: ${schema}`,
    "Rules: 4 options; one correctIndex 0–3; no all/none-of-the-above; UPSC prelims difficulty.",
    explRule,
    "Cover the full subject syllabus with varied topics; no duplicate stems.",
  ].join(" ");

  const userText = [
    `${input.subjectTitle} UPSC Prelims full mock.`,
    "Generate diverse, syllabus-aligned MCQs suitable for a timed 50-question test.",
    `Return exactly ${want} items in questions.`,
  ].join(" ");

  return { want, systemText, userText };
}

export function buildTestExplanationPrompt(
  items: { prompt: string; options: string[]; correctIndex: number; selectedIndex: number | null }[],
): { systemText: string; userText: string } {
  const payload = items.map((it, i) => ({
    n: i + 1,
    question: it.prompt,
    options: it.options,
    correctIndex: it.correctIndex,
    userSelected: it.selectedIndex,
  }));

  const systemText = [
    "UPSC tutor. Reply with JSON only.",
    'Schema: {"explanations":[{"index":1,"explanation":"str"}]}',
    "For each item, write a concise 1–3 line explanation: why the correct option is right.",
    "If the user picked wrong, briefly note why their choice is weaker when helpful.",
  ].join(" ");

  const userText = `Explain these MCQs:\n${JSON.stringify(payload)}`;

  return { systemText, userText };
}
