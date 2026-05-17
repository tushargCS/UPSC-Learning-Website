import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/db/prisma";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import type { TestSubmitResult } from "@/lib/testSessionTypes";
import { TEST_QUESTION_COUNT } from "@/lib/testExamData";
import { generateTestExplanations } from "@/services/testMcqAiProvider";
import {
  loadSessionQuestions,
  markSessionSubmitted,
} from "@/services/testSessionService";
import { ensureSubjectsSeeded, practiceSlugToSubjectId } from "@/services/subjectSeed";
import type { SelectorSubject } from "@/models/selectorSubject";

export type TestSubmitInput = {
  userId: string;
  sessionId: string;
  subject: PracticeSubjectSlug;
  subjectName: SelectorSubject;
  answers: (number | null)[];
  markedForReview: boolean[];
  timeTakenSeconds: number;
};

export async function submitTestAttempt(
  input: TestSubmitInput,
): Promise<{ ok: true; result: TestSubmitResult } | { ok: false; error: string }> {
  const questions = await loadSessionQuestions(input.sessionId, input.userId);
  if (!questions || questions.length === 0) {
    return { ok: false, error: "Session not found" };
  }

  const total = questions.length;
  if (input.answers.length !== total) {
    return { ok: false, error: "Answer count mismatch" };
  }

  await ensureSubjectsSeeded();
  const subjectId = practiceSlugToSubjectId(input.subject);
  if (!subjectId) return { ok: false, error: "Invalid subject" };

  let correct = 0;
  let attempted = 0;
  const graded = questions.map((q, i) => {
    const sel = input.answers[i] ?? null;
    const isCorrect = sel !== null && sel === q.correctIndex;
    if (sel !== null) attempted += 1;
    if (isCorrect) correct += 1;
    return {
      question: q,
      selectedIndex: sel,
      isCorrect,
      markedForReview: Boolean(input.markedForReview[i]),
    };
  });

  const incorrect = total - correct;
  const unattempted = total - attempted;
  const accuracyPct = total > 0 ? Math.round((correct / total) * 100) : 0;

  const explInputs = graded.map((g) => ({
    prompt: g.question.prompt,
    options: g.question.options,
    correctIndex: g.question.correctIndex,
    selectedIndex: g.selectedIndex,
  }));

  const explMap = new Map<number, string>();
  const chunkSize = 10;
  for (let i = 0; i < explInputs.length; i += chunkSize) {
    const slice = explInputs.slice(i, i + chunkSize);
    const batchMap = await generateTestExplanations(slice);
    for (const [localIdx, expl] of batchMap) {
      explMap.set(i + localIdx, expl);
    }
  }

  const items = graded.map((g, idx) => ({
    questionId: g.question.id,
    prompt: g.question.prompt,
    options: g.question.options,
    selectedIndex: g.selectedIndex,
    correctIndex: g.question.correctIndex,
    isCorrect: g.isCorrect,
    explanation: explMap.get(idx + 1) ?? g.question.explanation ?? null,
    markedForReview: g.markedForReview,
  }));

  const now = new Date();
  const timeTaken = Math.max(0, Math.min(input.timeTakenSeconds, TEST_QUESTION_COUNT * 3600));

  try {
    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const test = await tx.test.create({
        data: { subjectId, date: now },
      });

      await tx.userPerformance.create({
        data: {
          userId: input.userId,
          testId: test.id,
          subjectId,
          score: correct,
          totalQuestions: total,
          timeTakenSeconds: timeTaken,
          date: now,
          activityType: "Test",
        },
      });

      let qIndex = 0;
      for (const g of graded) {
        qIndex += 1;
        const explanation =
          explMap.get(qIndex) ?? g.question.explanation ?? null;
        const bank = await tx.bankQuestion.create({
          data: {
            subjectId,
            context: "test:ai",
            prompt: g.question.prompt,
            options: JSON.stringify(g.question.options),
            correctAnswer: g.question.correctIndex,
            explanation,
            sortOrder: test.id * 100 + qIndex,
            topicId: input.sessionId,
          },
        });

        await tx.userAnswer.create({
          data: {
            userId: input.userId,
            bankQuestionId: bank.id,
            selectedOption: g.selectedIndex,
            isCorrect: g.isCorrect,
            testId: test.id,
          },
        });
      }
    });

    await markSessionSubmitted(input.sessionId);

    return {
      ok: true,
      result: {
        correct,
        incorrect,
        attempted,
        unattempted,
        total,
        accuracyPct,
        timeTakenSeconds: timeTaken,
        items,
      },
    };
  } catch (e) {
    console.error("[submitTestAttempt]", e);
    return { ok: false, error: "Failed to save test attempt" };
  }
}
