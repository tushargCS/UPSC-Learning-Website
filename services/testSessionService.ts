import "server-only";
import { randomUUID } from "node:crypto";
import { prisma } from "@/db/prisma";
import type { PracticeQuestion, PracticeSubjectSlug } from "@/lib/practiceTypes";
import { subjectTitle } from "@/lib/practiceTypes";
import {
  TEST_BATCH_SIZE,
  TEST_INITIAL_BATCH_SIZE,
  TEST_QUESTION_COUNT,
} from "@/lib/testExamData";
import type { StoredTestQuestion, TestSessionResponse } from "@/lib/testSessionTypes";
import { generateTestMcqs, isTestAiConfigured } from "@/services/testMcqAiProvider";
import { ensureSubjectsSeeded, practiceSlugToSubjectId } from "@/services/subjectSeed";

function parseQuestionsJson(json: string): StoredTestQuestion[] {
  try {
    const arr = JSON.parse(json) as StoredTestQuestion[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function draftToQuestion(
  draft: { prompt: string; options: [string, string, string, string]; correctIndex: 0 | 1 | 2 | 3 },
  order: number,
): StoredTestQuestion {
  return {
    id: `test:${randomUUID()}`,
    prompt: draft.prompt,
    options: draft.options,
    correctIndex: draft.correctIndex,
    explanation: null,
    source: "ai",
    sessionOrder: order,
  };
}

async function generateBatch(
  subject: PracticeSubjectSlug,
  count: number,
): Promise<StoredTestQuestion[]> {
  const label = subjectTitle(subject);
  const drafts = await generateTestMcqs({
    subjectTitle: label,
    count,
    includeExplanations: false,
  });

  return drafts.map((d, i) => draftToQuestion(d, i));
}

export async function createTestSession(
  userId: string,
  subject: PracticeSubjectSlug,
): Promise<{ ok: true; session: TestSessionResponse } | { ok: false; error: string }> {
  if (!isTestAiConfigured()) {
    return {
      ok: false,
      error: "AI is not configured. Set GROQ_API_KEY or GEMINI_API_KEY in your environment.",
    };
  }

  await ensureSubjectsSeeded();
  const subjectId = practiceSlugToSubjectId(subject);
  if (!subjectId) return { ok: false, error: "Invalid subject" };

  const firstBatch = await generateBatch(subject, TEST_INITIAL_BATCH_SIZE);
  if (firstBatch.length < Math.min(5, TEST_INITIAL_BATCH_SIZE)) {
    return { ok: false, error: "Could not generate enough questions. Try again." };
  }

  const withOrder = firstBatch.map((q, i) => ({ ...q, sessionOrder: i }));
  const row = await prisma.aiTestSession.create({
    data: {
      userId,
      subjectId,
      status: withOrder.length >= TEST_QUESTION_COUNT ? "ready" : "loading",
      questionsJson: JSON.stringify(withOrder),
    },
  });

  return {
    ok: true,
    session: {
      sessionId: row.id,
      questions: withOrder.map(stripOrder),
      loadedCount: withOrder.length,
      total: TEST_QUESTION_COUNT,
      status: withOrder.length >= TEST_QUESTION_COUNT ? "ready" : "loading",
    },
  };
}

function stripOrder(q: StoredTestQuestion): PracticeQuestion {
  const { sessionOrder: _o, ...rest } = q;
  return rest;
}

export async function extendTestSession(
  sessionId: string,
  userId: string,
): Promise<{ ok: true; session: TestSessionResponse } | { ok: false; error: string }> {
  const row = await prisma.aiTestSession.findFirst({
    where: { id: sessionId, userId, status: { not: "submitted" } },
  });
  if (!row) return { ok: false, error: "Session not found" };

  const existing = parseQuestionsJson(row.questionsJson);
  if (existing.length >= TEST_QUESTION_COUNT) {
    return sessionResponseFromRow(row, existing);
  }

  const subjectId = row.subjectId;
  const subjectSlug =
    subjectId === 1 ? "polity" : subjectId === 2 ? "history" : subjectId === 3 ? "economy" : null;
  if (!subjectSlug) return { ok: false, error: "Invalid session subject" };

  const need = Math.min(TEST_BATCH_SIZE, TEST_QUESTION_COUNT - existing.length);
  const batch = await generateBatch(subjectSlug, need);
  const startOrder = existing.length;
  const appended = batch.map((q, i) => ({ ...q, sessionOrder: startOrder + i }));
  const merged = [...existing, ...appended].slice(0, TEST_QUESTION_COUNT);
  const status = merged.length >= TEST_QUESTION_COUNT ? "ready" : "loading";

  const updated = await prisma.aiTestSession.update({
    where: { id: sessionId },
    data: {
      questionsJson: JSON.stringify(merged),
      status,
    },
  });

  return sessionResponseFromRow(updated, merged);
}

function sessionResponseFromRow(
  row: { id: string; status: string },
  questions: StoredTestQuestion[],
): { ok: true; session: TestSessionResponse } {
  const loaded = questions.length;
  return {
    ok: true,
    session: {
      sessionId: row.id,
      questions: questions.map(stripOrder),
      loadedCount: loaded,
      total: TEST_QUESTION_COUNT,
      status:
        row.status === "ready" || loaded >= TEST_QUESTION_COUNT ? "ready" : "loading",
    },
  };
}

export async function getTestSession(
  sessionId: string,
  userId: string,
): Promise<{ ok: true; session: TestSessionResponse } | { ok: false; error: string }> {
  const row = await prisma.aiTestSession.findFirst({
    where: { id: sessionId, userId },
  });
  if (!row) return { ok: false, error: "Session not found" };
  if (row.status === "submitted") {
    return { ok: false, error: "Session already submitted" };
  }

  const questions = parseQuestionsJson(row.questionsJson);
  return sessionResponseFromRow(row, questions);
}

export async function loadSessionQuestions(
  sessionId: string,
  userId: string,
): Promise<StoredTestQuestion[] | null> {
  const row = await prisma.aiTestSession.findFirst({
    where: { id: sessionId, userId },
  });
  if (!row) return null;
  return parseQuestionsJson(row.questionsJson);
}

export async function markSessionSubmitted(sessionId: string): Promise<void> {
  await prisma.aiTestSession.update({
    where: { id: sessionId },
    data: { status: "submitted" },
  });
}
