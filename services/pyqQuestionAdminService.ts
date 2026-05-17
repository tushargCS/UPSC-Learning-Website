import "server-only";
import { prisma } from "@/db/prisma";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { letterToOptionIndex, parseOptionsJson, isPyqDifficulty } from "@/lib/pyqMcq";
import {
  isUpsSubjectLabel,
  practiceSlugToUpsSubject,
  upsSubjectToPracticeSlug,
  type UpsSubjectLabel,
} from "@/lib/pyqSubject";

export type PyqQuestionAdminRow = {
  id: string;
  subject: PracticeSubjectSlug;
  topic: string;
  year: number;
  difficulty: string;
  questionText: string;
  options: [string, string, string, string];
  correctAnswer: string;
  explanation: string;
  isActive: boolean;
  createdAt: string;
};

export type PyqQuestionWriteInput = {
  subject: string;
  topic: string;
  year: number;
  difficulty: string;
  questionText: string;
  options: [string, string, string, string];
  correctAnswer: string;
  explanation: string;
  isActive?: boolean;
};

function normalizeSubject(raw: string): UpsSubjectLabel | null {
  const s = raw.trim();
  if (isUpsSubjectLabel(s)) return s;
  const sl = s.toLowerCase();
  if (sl === "polity") return "Polity";
  if (sl === "history") return "History";
  if (sl === "economy") return "Economy";
  return null;
}

function validateWrite(input: PyqQuestionWriteInput): string | null {
  const subject = normalizeSubject(input.subject);
  if (!subject) return "Invalid subject.";
  if (!input.topic.trim()) return "Topic is required.";
  if (!Number.isInteger(input.year) || input.year < 1995 || input.year > 2035) {
    return "Year must be between 1995 and 2035.";
  }
  if (!isPyqDifficulty(input.difficulty)) return "Invalid difficulty.";
  const q = input.questionText.trim();
  if (q.length < 8) return "Question text is too short.";
  const opts = input.options.map((o) => o.trim());
  if (opts.some((o) => o.length === 0)) return "All four options are required.";
  const letter = input.correctAnswer.trim().toUpperCase();
  if (letterToOptionIndex(letter) === null) return "Correct answer must be A, B, C, or D.";
  return null;
}

export function validatePyqQuestionWrite(input: PyqQuestionWriteInput): string | null {
  return validateWrite(input);
}

export async function listPyqQuestions(
  subjectSlug: PracticeSubjectSlug,
): Promise<PyqQuestionAdminRow[]> {
  const ups = practiceSlugToUpsSubject(subjectSlug);
  const rows = await prisma.question.findMany({
    where: { subject: ups },
    orderBy: [{ year: "desc" }, { topic: "asc" }, { createdAt: "desc" }],
    take: 500,
  });
  return rows.map((r) => ({
    id: r.id,
    subject: upsSubjectToPracticeSlug(r.subject),
    topic: r.topic,
    year: r.year,
    difficulty: r.difficulty,
    questionText: r.questionText,
    options: (parseOptionsJson(r.options) ?? ["", "", "", ""]) as [
      string,
      string,
      string,
      string,
    ],
    correctAnswer: r.correctAnswer.trim().toUpperCase(),
    explanation: r.explanation,
    isActive: r.isActive,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function createPyqQuestion(
  input: PyqQuestionWriteInput,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const err = validateWrite(input);
  if (err) return { ok: false, error: err };
  const subject = normalizeSubject(input.subject)!;
  const row = await prisma.question.create({
    data: {
      subject,
      topic: input.topic.trim(),
      year: input.year,
      difficulty: input.difficulty,
      questionText: input.questionText.trim(),
      options: JSON.stringify(input.options.map((o) => o.trim())),
      correctAnswer: input.correctAnswer.trim().toUpperCase(),
      explanation: input.explanation.trim(),
      isActive: input.isActive ?? true,
    },
  });
  return { ok: true, id: row.id };
}

export async function updatePyqQuestion(
  id: string,
  input: PyqQuestionWriteInput,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const err = validateWrite(input);
  if (err) return { ok: false, error: err };
  const subject = normalizeSubject(input.subject)!;
  const existing = await prisma.question.findUnique({ where: { id } });
  if (!existing) return { ok: false, error: "Question not found." };
  await prisma.question.update({
    where: { id },
    data: {
      subject,
      topic: input.topic.trim(),
      year: input.year,
      difficulty: input.difficulty,
      questionText: input.questionText.trim(),
      options: JSON.stringify(input.options.map((o) => o.trim())),
      correctAnswer: input.correctAnswer.trim().toUpperCase(),
      explanation: input.explanation.trim(),
      isActive: input.isActive ?? existing.isActive,
    },
  });
  return { ok: true };
}

export async function deletePyqQuestion(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await prisma.question.delete({ where: { id } });
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not delete question." };
  }
}

export async function setPyqQuestionActive(
  id: string,
  isActive: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await prisma.question.update({ where: { id }, data: { isActive } });
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not update question." };
  }
}

export async function getPyqQuestionForAdmin(
  id: string,
): Promise<PyqQuestionAdminRow | null> {
  const r = await prisma.question.findUnique({ where: { id } });
  if (!r) return null;
  const opts = parseOptionsJson(r.options);
  if (!opts) return null;
  return {
    id: r.id,
    subject: upsSubjectToPracticeSlug(r.subject),
    topic: r.topic,
    year: r.year,
    difficulty: r.difficulty,
    questionText: r.questionText,
    options: opts,
    correctAnswer: r.correctAnswer.trim().toUpperCase(),
    explanation: r.explanation,
    isActive: r.isActive,
    createdAt: r.createdAt.toISOString(),
  };
}
