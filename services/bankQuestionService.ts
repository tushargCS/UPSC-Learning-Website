import "server-only";
import type { PracticeModeSlug, PracticeQuestion, PracticeSubjectSlug } from "@/lib/practiceTypes";
import { shuffledCopy } from "@/lib/shuffleArray";
import { prisma } from "@/db/prisma";
import { AI_HYBRID_BANK_CONTEXT } from "@/lib/aiPracticeConstants";
import { BANK_CONTEXT_TEST, bankContextForPractice } from "@/lib/questionContext";
import { ensureSubjectsSeeded, practiceSlugToSubjectId } from "@/services/subjectSeed";

export function rowToPracticeQuestion(row: {
  id: number;
  prompt: string;
  options: string;
  correctAnswer: number;
  explanation?: string | null;
  context?: string;
}): PracticeQuestion | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(row.options) as unknown;
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length !== 4) return null;
  const opts = parsed.map(String) as [string, string, string, string];
  const ci = row.correctAnswer;
  if (ci !== 0 && ci !== 1 && ci !== 2 && ci !== 3) return null;
  const out: PracticeQuestion = {
    id: String(row.id),
    prompt: row.prompt,
    options: opts,
    correctIndex: ci,
  };
  if (row.explanation != null && row.explanation.trim() !== "") {
    out.explanation = row.explanation.trim();
  }
  if (row.context === AI_HYBRID_BANK_CONTEXT) {
    out.source = "ai";
  } else if (row.context?.startsWith("practice:")) {
    out.source = "bank";
  }
  return out;
}

export async function fetchBankQuestionsForPractice(
  subject: PracticeSubjectSlug,
  mode: PracticeModeSlug,
): Promise<PracticeQuestion[]> {
  await ensureSubjectsSeeded();
  const subjectId = practiceSlugToSubjectId(subject);
  if (!subjectId) return [];

  const context = bankContextForPractice(mode);
  const rows = await prisma.bankQuestion.findMany({
    where: { subjectId, context },
    orderBy: { sortOrder: "asc" },
  });

  const out: PracticeQuestion[] = [];
  for (const r of rows) {
    const q = rowToPracticeQuestion({
      id: r.id,
      prompt: r.prompt,
      options: r.options,
      correctAnswer: r.correctAnswer,
      explanation: r.explanation,
      context: r.context,
    });
    if (q) out.push(q);
  }
  return shuffledCopy(out);
}

export async function fetchBankQuestionsForTest(
  subject: PracticeSubjectSlug,
): Promise<PracticeQuestion[]> {
  await ensureSubjectsSeeded();
  const subjectId = practiceSlugToSubjectId(subject);
  if (!subjectId) return [];

  const rows = await prisma.bankQuestion.findMany({
    where: { subjectId, context: BANK_CONTEXT_TEST },
    orderBy: { sortOrder: "asc" },
  });

  const out: PracticeQuestion[] = [];
  for (const r of rows) {
    const q = rowToPracticeQuestion({
      id: r.id,
      prompt: r.prompt,
      options: r.options,
      correctAnswer: r.correctAnswer,
      explanation: r.explanation,
      context: r.context,
    });
    if (q) out.push(q);
  }
  return shuffledCopy(out);
}
