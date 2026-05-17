import type { PracticeQuestion } from "@/lib/practiceTypes";

export type AiMcqDraft = {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
};

const MAX_OPT_LEN = 420;
const MAX_PROMPT_LEN = 1200;
const MIN_PROMPT = 24;
const MIN_EXPL = 10;
const MAX_EXPL_LEN = 360;

function trimOpt(s: string): string {
  const t = s.trim();
  return t.length > MAX_OPT_LEN ? t.slice(0, MAX_OPT_LEN) : t;
}

function parseMcqCore(raw: unknown): {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
} | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const prompt = typeof o.question === "string" ? o.question.trim() : "";
  let expl = typeof o.explanation === "string" ? o.explanation.trim() : "";
  if (expl.length > MAX_EXPL_LEN) expl = expl.slice(0, MAX_EXPL_LEN).trim();
  const opts = o.options;
  const ci = o.correctIndex ?? o.correctAnswer;
  if (!Array.isArray(opts) || opts.length !== 4) return null;
  const four = opts.map((x) => trimOpt(String(x))) as [
    string,
    string,
    string,
    string,
  ];
  if (four.some((s) => s.length < 2)) return null;
  if (prompt.length < MIN_PROMPT || prompt.length > MAX_PROMPT_LEN) return null;
  if (typeof ci !== "number" || !Number.isInteger(ci) || ci < 0 || ci > 3) return null;
  return {
    prompt,
    options: four,
    correctIndex: ci as 0 | 1 | 2 | 3,
    explanation: expl,
  };
}

export function validateAiMcqDraft(raw: unknown): AiMcqDraft | null {
  const core = parseMcqCore(raw);
  if (!core || core.explanation.length < MIN_EXPL) return null;
  return core;
}

/** Test generation: explanations are produced after submit. */
export function validateAiMcqDraftNoExplanation(raw: unknown): Omit<AiMcqDraft, "explanation"> | null {
  const core = parseMcqCore(raw);
  if (!core) return null;
  return {
    prompt: core.prompt,
    options: core.options,
    correctIndex: core.correctIndex,
  };
}

function stripJsonFence(content: string): string {
  const t = content.trim();
  if (!t.startsWith("```")) return t;
  return t
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/u, "")
    .trim();
}

function parseQuestionsArray<T>(
  content: string,
  validate: (raw: unknown) => T | null,
): T[] {
  let parsed: unknown;
  const cleaned = stripJsonFence(content);
  try {
    parsed = JSON.parse(cleaned) as unknown;
  } catch {
    return [];
  }
  const root = parsed as Record<string, unknown>;
  const arr = root.questions;
  if (!Array.isArray(arr)) return [];
  const out: T[] = [];
  for (const item of arr) {
    const v = validate(item);
    if (v) out.push(v);
  }
  return out;
}

export function parseAiMcqJsonArray(content: string): AiMcqDraft[] {
  return parseQuestionsArray(content, validateAiMcqDraft);
}

export function parseAiMcqJsonArrayNoExplanation(
  content: string,
): Omit<AiMcqDraft, "explanation">[] {
  return parseQuestionsArray(content, validateAiMcqDraftNoExplanation);
}

export function parseExplanationJsonArray(
  content: string,
): { index: number; explanation: string }[] {
  let parsed: unknown;
  const cleaned = stripJsonFence(content);
  try {
    parsed = JSON.parse(cleaned) as unknown;
  } catch {
    return [];
  }
  const root = parsed as Record<string, unknown>;
  const arr = root.explanations;
  if (!Array.isArray(arr)) return [];
  const out: { index: number; explanation: string }[] = [];
  for (const item of arr) {
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const index = o.index;
    let expl = typeof o.explanation === "string" ? o.explanation.trim() : "";
    if (expl.length > MAX_EXPL_LEN) expl = expl.slice(0, MAX_EXPL_LEN).trim();
    if (typeof index !== "number" || !Number.isInteger(index) || index < 1) continue;
    if (expl.length < MIN_EXPL) continue;
    out.push({ index, explanation: expl });
  }
  return out;
}

export function aiDraftToPracticeQuestion(
  draft: AiMcqDraft,
  id: string,
): PracticeQuestion {
  return {
    id,
    prompt: draft.prompt,
    options: draft.options,
    correctIndex: draft.correctIndex,
    explanation: draft.explanation,
    source: "ai",
  };
}
