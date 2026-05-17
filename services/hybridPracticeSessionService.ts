import "server-only";
import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/db/prisma";
import { PRACTICE_QUESTION_COUNT } from "@/lib/practiceData";
import { bankContextForPractice } from "@/lib/questionContext";
import { shuffledCopy } from "@/lib/shuffleArray";
import type { PracticeQuestion, PracticeSubjectSlug } from "@/lib/practiceTypes";
import { subjectTitle } from "@/lib/practiceTypes";
import { rowToPracticeQuestion } from "@/services/bankQuestionService";
import { generateHybridMcqs, isHybridAiConfigured } from "@/services/hybridMcqAiProvider";
import { ensureSubjectsSeeded, practiceSlugToSubjectId } from "@/services/subjectSeed";
import type { PracticeDifficultyParam } from "@/lib/practiceDifficulty";
import type { HybridSessionMeta } from "@/lib/hybridPracticeTypes";
import { aiDraftToPracticeQuestion } from "@/lib/aiMcqValidation";

export type { HybridSessionMeta } from "@/lib/hybridPracticeTypes";

export type ScopedHybridOpts = {
  mode: "topic-wise" | "chapter-wise";
  /** Resolved admin topic/chapter ids (stored as strings on bank rows) */
  selectionIds: number[];
  /** Display names sent to the AI prompt */
  selectionNames: string[];
  difficulty: PracticeDifficultyParam;
  userId?: string | null;
};

function buildBankWhere(
  subjectId: number,
  mode: "topic-wise" | "chapter-wise",
  selectionIds: number[],
): Prisma.BankQuestionWhereInput {
  const context = bankContextForPractice(mode);
  const base: Prisma.BankQuestionWhereInput = { subjectId, context };

  if (selectionIds.length === 0) {
    return { ...base, id: -1 };
  }

  const idStrings = selectionIds.map(String);

  if (mode === "topic-wise") {
    return { ...base, topicId: { in: idStrings } };
  }

  return { ...base, chapterSlug: { in: idStrings } };
}

async function fetchBankRowsForHybrid(
  subject: PracticeSubjectSlug,
  mode: "topic-wise" | "chapter-wise",
  selectionIds: number[],
) {
  await ensureSubjectsSeeded();
  const subjectId = practiceSlugToSubjectId(subject);
  if (!subjectId) return [];

  const where = buildBankWhere(subjectId, mode, selectionIds);
  return prisma.bankQuestion.findMany({ where, orderBy: { sortOrder: "asc" } });
}

export async function buildScopedHybridPracticeQuestionSet(
  subject: PracticeSubjectSlug,
  opts: ScopedHybridOpts,
): Promise<{ questions: PracticeQuestion[]; meta: HybridSessionMeta }> {
  void opts.userId;

  const { mode, selectionIds, selectionNames } = opts;
  const aiConfigured = isHybridAiConfigured();
  const strictLabels = selectionNames.filter(Boolean);

  if (strictLabels.length === 0) {
    return {
      questions: [],
      meta: {
        aiConfigured,
        aiRequested: false,
        aiCount: 0,
        bankSelected: 0,
        aiDegraded: false,
        topicId: null,
        chapterSlug: null,
        difficulty: opts.difficulty,
        selections: [],
      },
    };
  }

  const rows = await fetchBankRowsForHybrid(subject, mode, selectionIds);
  const bankPool: PracticeQuestion[] = [];
  for (const r of rows) {
    const q = rowToPracticeQuestion({
      id: r.id,
      prompt: r.prompt,
      options: r.options,
      correctAnswer: r.correctAnswer,
      explanation: r.explanation,
      context: r.context,
    });
    if (q) bankPool.push({ ...q, source: "bank" });
  }

  const shuffledBank = shuffledCopy(bankPool);
  const target = PRACTICE_QUESTION_COUNT;
  const halfFromBank = Math.floor(target / 2);
  const nDb = Math.min(shuffledBank.length, halfFromBank);
  const dbSlice = shuffledBank.slice(0, nDb);
  let nAi = Math.max(0, target - dbSlice.length);

  const subjectLabel = subjectTitle(subject);
  let aiCount = 0;
  const combined: PracticeQuestion[] = [...dbSlice];

  if (nAi > 0 && aiConfigured) {
    const drafts = await generateHybridMcqs({
      subjectTitle: subjectLabel,
      mode,
      strictScopeLabels: strictLabels,
      count: nAi + 1,
      difficulty: opts.difficulty,
    });

    if (drafts.length > 0) {
      const accepted: PracticeQuestion[] = [];
      for (const d of drafts) {
        if (accepted.length >= nAi) break;
        accepted.push(aiDraftToPracticeQuestion(d, `ai:${randomUUID()}`));
        aiCount += 1;
      }
      combined.push(...accepted);
    }
  }

  const extraBank = shuffledBank.slice(nDb);
  let fill = combined.length;
  let xi = 0;
  while (fill < target && xi < extraBank.length) {
    combined.push(extraBank[xi]!);
    xi += 1;
    fill += 1;
  }

  const final = shuffledCopy(combined).slice(0, target);
  const aiDegraded = nAi > 0 && aiConfigured && aiCount === 0 && final.length > 0;

  return {
    questions: final,
    meta: {
      aiConfigured,
      aiRequested: nAi > 0,
      aiCount,
      bankSelected: dbSlice.length,
      aiDegraded,
      topicId: mode === "topic-wise" ? selectionIds.join(",") : null,
      chapterSlug: mode === "chapter-wise" ? selectionIds.join(",") : null,
      difficulty: opts.difficulty,
      selections: strictLabels,
    },
  };
}
