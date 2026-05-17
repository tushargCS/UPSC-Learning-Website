import "server-only";
import type { Prisma } from "@prisma/client";
import type { DayRecord } from "@/app/data/performanceData";
import type { SelectorSubject } from "@/models/selectorSubject";
import { calendarDayKeyInTimeZone, isValidIanaTimeZone } from "@/lib/calendarDayKey";
import { prisma } from "@/db/prisma";
import { ensureSubjectsSeeded, subjectNameToId } from "./subjectSeed";

export type SaveAttemptAnswerInput = {
  bankQuestionId: number;
  selectedIndex: number | null;
};

export type SaveTestPerformanceInput = {
  userId: string;
  subjectName: SelectorSubject;
  score: number;
  totalQuestions: number;
  activityType: "Practice" | "Test";
  answers: SaveAttemptAnswerInput[];
  timeTakenSeconds?: number | null;
};

export async function saveTestPerformance(
  input: SaveTestPerformanceInput,
): Promise<{ ok: true } | { ok: false; error: string }> {
  await ensureSubjectsSeeded();
  const subjectId = subjectNameToId(input.subjectName);
  if (!subjectId) {
    return { ok: false, error: "Invalid subject" };
  }

  const userId = input.userId;
  if (!userId) {
    return { ok: false, error: "Unauthorized" };
  }

  const answers = input.answers;
  if (answers.length > 0) {
    const ids = answers.map((a) => a.bankQuestionId);
    if (new Set(ids).size !== ids.length) {
      return { ok: false, error: "Duplicate question in attempt" };
    }
  }

  const now = new Date();

  try {
    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const test = await tx.test.create({
        data: { subjectId, date: now },
      });

      await tx.userPerformance.create({
        data: {
          userId,
          testId: test.id,
          subjectId,
          score: input.score,
          totalQuestions: input.totalQuestions,
          timeTakenSeconds: input.timeTakenSeconds ?? null,
          date: now,
          activityType: input.activityType,
        },
      });

      if (answers.length === 0) {
        return;
      }

      const ids = answers.map((a) => a.bankQuestionId);
      const bankRows = await tx.bankQuestion.findMany({
        where: { subjectId, id: { in: ids } },
      });
      if (bankRows.length !== ids.length) {
        throw new Error("INVALID_BANK_QUESTIONS");
      }

      type BankQuestionRow = Awaited<
        ReturnType<Prisma.TransactionClient["bankQuestion"]["findMany"]>
      >[number];
      const byId = new Map<number, BankQuestionRow>(
        bankRows.map((r: BankQuestionRow): [number, BankQuestionRow] => [r.id, r]),
      );

      for (const a of answers) {
        const bq = byId.get(a.bankQuestionId);
        if (!bq) throw new Error("INVALID_BANK_QUESTIONS");
        const sel = a.selectedIndex;
        const isCorrect =
          sel !== null && sel !== undefined && sel === bq.correctAnswer;
        await tx.userAnswer.create({
          data: {
            userId,
            bankQuestionId: bq.id,
            selectedOption: sel ?? null,
            isCorrect,
            testId: test.id,
          },
        });
      }
    });

    return { ok: true };
  } catch (e) {
    if (e instanceof Error && e.message === "INVALID_BANK_QUESTIONS") {
      return { ok: false, error: "Invalid or mismatched question ids" };
    }
    console.error(e);
    return { ok: false, error: "Failed to save performance" };
  }
}

/** Shape expected by PerformanceFooter / performanceData consumers */
export async function fetchPerformanceByUserId(
  userId: string,
  subjectName: SelectorSubject,
  timeZone = "UTC",
  activityFilter?: "Test" | "Practice",
): Promise<Record<string, DayRecord>> {
  await ensureSubjectsSeeded();
  if (!userId) return {};

  const subjectId = subjectNameToId(subjectName);
  if (!subjectId) return {};

  const rows = await prisma.userPerformance.findMany({
    where: {
      subjectId,
      userId,
      ...(activityFilter ? { activityType: activityFilter } : {}),
    },
    orderBy: { date: "desc" },
    select: {
      date: true,
      score: true,
      totalQuestions: true,
      activityType: true,
    },
  });

  const byDate: Record<string, DayRecord> = {};
  const tz = isValidIanaTimeZone(timeZone) ? timeZone : "UTC";

  for (const row of rows) {
    const key = calendarDayKeyInTimeZone(new Date(row.date), tz);
    if (!byDate[key]) byDate[key] = {};

    const activity = row.activityType === "Test" ? "Test" : "Practice";
    if (byDate[key][activity]) continue;

    byDate[key][activity] = {
      score: row.score,
      total: row.totalQuestions,
    };
  }

  return byDate;
}
