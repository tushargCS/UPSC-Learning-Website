import "server-only";
import type { PracticeBankAdminMode } from "@/lib/practiceBankAdminTypes";
import { prisma } from "@/db/prisma";
import { bankContextForPractice } from "@/lib/questionContext";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { ensureSubjectsSeeded, practiceSlugToSubjectId } from "@/services/subjectSeed";

const ALLOWED_CONTEXTS = new Set([
  bankContextForPractice("topic-wise"),
  bankContextForPractice("chapter-wise"),
]);

export type PracticeBankAdminRow = {
  id: number;
  prompt: string;
  options: [string, string, string, string];
  correctAnswer: number;
  explanation: string | null;
  sortOrder: number;
  topicId: string | null;
  chapterSlug: string | null;
  context: string;
};

function parseOptionsJson(raw: string): [string, string, string, string] | null {
  try {
    const v = JSON.parse(raw) as unknown;
    if (!Array.isArray(v) || v.length !== 4) return null;
    return v.map(String) as [string, string, string, string];
  } catch {
    return null;
  }
}

export async function listPracticeBankForAdmin(
  subject: PracticeSubjectSlug,
  mode: PracticeBankAdminMode,
): Promise<PracticeBankAdminRow[]> {
  await ensureSubjectsSeeded();
  const subjectId = practiceSlugToSubjectId(subject);
  if (!subjectId) return [];

  const context = bankContextForPractice(mode);
  const rows = await prisma.bankQuestion.findMany({
    where: { subjectId, context },
    orderBy: { sortOrder: "asc" },
  });

  const out: PracticeBankAdminRow[] = [];
  for (const r of rows) {
    const opts = parseOptionsJson(r.options);
    if (!opts) continue;
    out.push({
      id: r.id,
      prompt: r.prompt,
      options: opts,
      correctAnswer: r.correctAnswer,
      explanation: r.explanation,
      sortOrder: r.sortOrder,
      topicId: r.topicId,
      chapterSlug: r.chapterSlug,
      context: r.context,
    });
  }
  return out;
}

export type PracticeBankWriteInput = {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation?: string | null;
  topicId?: string | null;
  chapterSlug?: string | null;
};

function validateWrite(input: PracticeBankWriteInput): { ok: true } | { ok: false; error: string } {
  const p = input.prompt?.trim() ?? "";
  if (p.length < 8) return { ok: false, error: "Prompt is too short." };
  if (!Array.isArray(input.options) || input.options.length !== 4) {
    return { ok: false, error: "Exactly four options are required." };
  }
  if (input.options.some((o) => !String(o).trim())) {
    return { ok: false, error: "Each option must be non-empty." };
  }
  const ci = input.correctIndex;
  if (ci !== 0 && ci !== 1 && ci !== 2 && ci !== 3) {
    return { ok: false, error: "correctIndex must be 0, 1, 2, or 3." };
  }
  return { ok: true };
}

async function nextSortOrder(subjectId: number, context: string): Promise<number> {
  const agg = await prisma.bankQuestion.aggregate({
    where: { subjectId, context },
    _max: { sortOrder: true },
  });
  return (agg._max.sortOrder ?? -1) + 1;
}

export async function createPracticeBankQuestion(
  subject: PracticeSubjectSlug,
  mode: PracticeBankAdminMode,
  input: PracticeBankWriteInput,
): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  const v = validateWrite(input);
  if (!v.ok) return v;

  await ensureSubjectsSeeded();
  const subjectId = practiceSlugToSubjectId(subject);
  if (!subjectId) return { ok: false, error: "Invalid subject" };

  const context = bankContextForPractice(mode);
  const sortOrder = await nextSortOrder(subjectId, context);
  const topicId = input.topicId?.trim() || null;
  const chapterSlug = input.chapterSlug?.trim() || null;
  const expl = input.explanation?.trim() || null;

  try {
    const row = await prisma.bankQuestion.create({
      data: {
        subjectId,
        context,
        prompt: input.prompt.trim(),
        options: JSON.stringify(input.options),
        correctAnswer: input.correctIndex,
        explanation: expl,
        sortOrder,
        topicId,
        chapterSlug,
      },
    });
    return { ok: true, id: row.id };
  } catch (e) {
    console.error("[createPracticeBankQuestion]", e);
    return { ok: false, error: "Could not create question." };
  }
}

export async function updatePracticeBankQuestion(
  id: number,
  input: Partial<PracticeBankWriteInput>,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const existing = await prisma.bankQuestion.findUnique({ where: { id } });
  if (!existing || !ALLOWED_CONTEXTS.has(existing.context)) {
    return { ok: false, error: "Question not found or not editable in this bank." };
  }

  const next: {
    prompt?: string;
    options?: string;
    correctAnswer?: number;
    explanation?: string | null;
    topicId?: string | null;
    chapterSlug?: string | null;
  } = {};

  if (input.prompt !== undefined) {
    const p = input.prompt.trim();
    if (p.length < 8) return { ok: false, error: "Prompt is too short." };
    next.prompt = p;
  }
  if (input.options !== undefined) {
    if (!Array.isArray(input.options) || input.options.length !== 4) {
      return { ok: false, error: "Exactly four options are required." };
    }
    if (input.options.some((o) => !String(o).trim())) {
      return { ok: false, error: "Each option must be non-empty." };
    }
    next.options = JSON.stringify(input.options);
  }
  if (input.correctIndex !== undefined) {
    const ci = input.correctIndex;
    if (ci !== 0 && ci !== 1 && ci !== 2 && ci !== 3) {
      return { ok: false, error: "correctIndex must be 0–3." };
    }
    next.correctAnswer = ci;
  }
  if (input.explanation !== undefined) {
    next.explanation = input.explanation?.trim() || null;
  }
  if (input.topicId !== undefined) {
    next.topicId = input.topicId?.trim() || null;
  }
  if (input.chapterSlug !== undefined) {
    next.chapterSlug = input.chapterSlug?.trim() || null;
  }

  if (Object.keys(next).length === 0) {
    return { ok: false, error: "No changes provided." };
  }

  try {
    await prisma.bankQuestion.update({ where: { id }, data: next });
    return { ok: true };
  } catch (e) {
    console.error("[updatePracticeBankQuestion]", e);
    return { ok: false, error: "Could not update question." };
  }
}

export async function deletePracticeBankQuestion(
  id: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const existing = await prisma.bankQuestion.findUnique({ where: { id } });
  if (!existing || !ALLOWED_CONTEXTS.has(existing.context)) {
    return { ok: false, error: "Question not found or not deletable from this bank." };
  }
  try {
    await prisma.bankQuestion.delete({ where: { id } });
    return { ok: true };
  } catch (e) {
    console.error("[deletePracticeBankQuestion]", e);
    return { ok: false, error: "Could not delete question." };
  }
}
