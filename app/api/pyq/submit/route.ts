import { AppError, badRequest } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireSession } from "@/lib/requireSession";
import { indexToLetter, letterToOptionIndex, parseOptionsJson } from "@/lib/pyqMcq";
import { practiceSlugToUpsSubject } from "@/lib/pyqSubject";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import { prisma } from "@/db/prisma";

export const dynamic = "force-dynamic";

type AnswerIn = { questionId?: string; selectedIndex?: number | null };

export const POST = withApiRoute(async (request) => {
  const { userId } = await requireSession();
  const body = await parseJsonBody<{
    subject?: string;
    secondsElapsed?: number;
    answers?: AnswerIn[];
  }>(request);

  const subject = body.subject ?? "";
  if (!isPracticeSubjectSlug(subject)) {
    throw badRequest("Invalid subject");
  }
  const slug = subject as PracticeSubjectSlug;
  const ups = practiceSlugToUpsSubject(slug);

  const raw = Array.isArray(body.answers) ? body.answers : [];
  const chosen = new Map<string, number | null>();
  for (const a of raw) {
    const qid = typeof a.questionId === "string" ? a.questionId.trim() : "";
    if (!qid) continue;
    let selectedIndex: number | null = null;
    if (
      typeof a.selectedIndex === "number" &&
      Number.isInteger(a.selectedIndex) &&
      a.selectedIndex >= 0 &&
      a.selectedIndex <= 3
    ) {
      selectedIndex = a.selectedIndex;
    }
    chosen.set(qid, selectedIndex);
  }

  if (chosen.size === 0) {
    throw badRequest("answers required");
  }

  const ids = [...chosen.keys()];

  const seconds =
    typeof body.secondsElapsed === "number" && Number.isFinite(body.secondsElapsed)
      ? Math.max(0, Math.floor(body.secondsElapsed))
      : 0;

  const rows = await prisma.question.findMany({
    where: { id: { in: ids }, subject: ups },
  });
  if (rows.length !== ids.length) {
    throw badRequest("Some questions were not found for this subject.");
  }
  const byId = new Map(rows.map((r) => [r.id, r]));

  const items: {
    questionId: string;
    topic: string;
    year: number;
    difficulty: string;
    questionText: string;
    options: [string, string, string, string];
    selectedIndex: number | null;
    selectedLetter: string | null;
    correctLetter: string;
    isCorrect: boolean;
    explanation: string;
  }[] = [];

  const topicStats = new Map<string, { c: number; t: number }>();
  let score = 0;

  const attemptsPayload: {
    userId: string;
    questionId: string;
    selectedAnswer: string;
    isCorrect: boolean;
  }[] = [];

  for (const [qid, selectedIndex] of chosen) {
    const row = byId.get(qid);
    if (!row) {
      throw badRequest("Unknown or mismatched question id.");
    }
    const opts = parseOptionsJson(row.options);
    if (!opts) {
      throw new AppError("Invalid question data in database.", 500);
    }
    const correctIdx = letterToOptionIndex(row.correctAnswer);
    if (correctIdx === null) {
      throw new AppError("Invalid correct answer in database.", 500);
    }
    const correctLetter = indexToLetter(correctIdx);
    if (!correctLetter) {
      throw new AppError("Internal error", 500);
    }

    const isCorrect = selectedIndex !== null && selectedIndex === correctIdx;
    if (isCorrect) score += 1;

    const selectedLetter = selectedIndex !== null ? indexToLetter(selectedIndex) : null;

    const selectedAnswer = selectedLetter ?? "";

    attemptsPayload.push({
      userId,
      questionId: row.id,
      selectedAnswer,
      isCorrect,
    });

    const st = topicStats.get(row.topic) ?? { c: 0, t: 0 };
    st.t += 1;
    if (isCorrect) st.c += 1;
    topicStats.set(row.topic, st);

    items.push({
      questionId: row.id,
      topic: row.topic,
      year: row.year,
      difficulty: row.difficulty,
      questionText: row.questionText,
      options: opts,
      selectedIndex,
      selectedLetter,
      correctLetter,
      isCorrect,
      explanation: row.explanation,
    });
  }

  await prisma.userAttempt.createMany({ data: attemptsPayload });

  const total = items.length;
  const accuracyPct = total === 0 ? 0 : Math.round((score / total) * 1000) / 10;

  const topicAccuracy = [...topicStats.entries()].map(([topic, v]) => ({
    topic,
    correct: v.c,
    total: v.t,
    accuracyPct: v.t === 0 ? 0 : Math.round((v.c / v.t) * 1000) / 10,
  }));
  topicAccuracy.sort((a, b) => a.accuracyPct - b.accuracyPct);

  const weakTopics = topicAccuracy
    .filter((t) => t.total >= 1 && t.accuracyPct < 60)
    .map((t) => t.topic);

  const wrongIds = items.filter((i) => !i.isCorrect).map((i) => i.questionId);

  return jsonOk({
    score,
    total,
    accuracyPct,
    secondsElapsed: seconds,
    items,
    topicAccuracy,
    weakTopics,
    wrongQuestionIds: wrongIds,
  });
}, "[pyq/submit POST]");
