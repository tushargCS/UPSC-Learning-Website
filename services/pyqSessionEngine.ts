import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { isPyqDifficulty, letterToOptionIndex, parseOptionsJson, type PyqDifficulty } from "@/lib/pyqMcq";
import { practiceSlugToUpsSubject } from "@/lib/pyqSubject";
import type {
  PyqDifficultyFilter,
  PyqPracticeMode,
  PyqSessionQuestionPublic,
} from "@/lib/pyqSessionTypes";
import { prisma } from "@/db/prisma";

type LightRow = {
  id: string;
  difficulty: string;
  topic: string;
  year: number;
};

const DIFF_ORDER: PyqDifficulty[] = ["easy", "medium", "hard"];

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function allocateDifficultyCounts(
  total: number,
  filter: PyqDifficultyFilter,
): Record<PyqDifficulty, number> {
  if (filter !== "mixed") {
    return {
      easy: filter === "easy" ? total : 0,
      medium: filter === "medium" ? total : 0,
      hard: filter === "hard" ? total : 0,
    };
  }
  const easy = Math.max(0, Math.floor(total * 0.3));
  const medium = Math.max(0, Math.floor(total * 0.4));
  const hard = Math.max(0, total - easy - medium);
  return { easy, medium, hard };
}

function pickRoundRobinByTopic(candidates: LightRow[], take: number): LightRow[] {
  const byTopic = new Map<string, LightRow[]>();
  for (const c of candidates) {
    const list = byTopic.get(c.topic) ?? [];
    list.push(c);
    byTopic.set(c.topic, list);
  }
  for (const list of byTopic.values()) {
    shuffleInPlace(list);
  }
  const topics = shuffleInPlace([...byTopic.keys()]);
  const out: LightRow[] = [];
  let guard = 0;
  while (out.length < take && topics.length > 0 && guard < take + 20) {
    guard += 1;
    let addedThisRound = false;
    for (const t of topics) {
      if (out.length >= take) break;
      const list = byTopic.get(t);
      if (!list || list.length === 0) continue;
      const next = list.pop();
      if (next) {
        out.push(next);
        addedThisRound = true;
      }
    }
    if (!addedThisRound) break;
  }
  return out;
}

function pickFromBucket(
  pool: LightRow[],
  need: number,
  already: Set<string>,
): LightRow[] {
  const free = pool.filter((p) => !already.has(p.id));
  shuffleInPlace(free);
  return free.slice(0, need);
}

export async function fetchPyqMeta(subject: PracticeSubjectSlug): Promise<{
  years: number[];
  topics: string[];
}> {
  const ups = practiceSlugToUpsSubject(subject);
  const [yearRows, topicRows] = await Promise.all([
    prisma.question.findMany({
      where: { subject: ups, isActive: true },
      distinct: ["year"],
      select: { year: true },
    }),
    prisma.question.findMany({
      where: { subject: ups, isActive: true },
      distinct: ["topic"],
      select: { topic: true },
    }),
  ]);
  const years = [...new Set(yearRows.map((r) => r.year))].sort((a, b) => b - a);
  const topics = [...new Set(topicRows.map((r) => r.topic))].sort((a, b) =>
    a.localeCompare(b),
  );
  return { years, topics };
}

export type BuildPyqSessionInput = {
  subject: PracticeSubjectSlug;
  setupMode: PyqPracticeMode;
  years: number[];
  topics: string[];
  count: 10 | 20 | 30;
  difficulty: PyqDifficultyFilter;
  userId: string;
  excludeAttempted: boolean;
};

export type BuildPyqSessionResult =
  | { ok: true; questions: PyqSessionQuestionPublic[]; totalCount: number }
  | { ok: false; error: string };

export async function buildPyqSession(
  input: BuildPyqSessionInput,
): Promise<BuildPyqSessionResult> {
  const ups = practiceSlugToUpsSubject(input.subject);

  const meta = await fetchPyqMeta(input.subject);
  const useYears =
    input.setupMode === "year-wise"
      ? input.years.length > 0
        ? input.years
        : meta.years
      : input.years.length > 0
        ? input.years
        : [];
  const useTopics =
    input.setupMode === "topic-wise"
      ? input.topics.length > 0
        ? input.topics
        : meta.topics
      : input.topics.length > 0
        ? input.topics
        : [];

  const yearFilter =
    input.setupMode === "mixed"
      ? input.years.length > 0
        ? { in: input.years }
        : undefined
      : input.setupMode === "year-wise"
        ? { in: useYears }
        : input.years.length > 0
          ? { in: input.years }
          : undefined;

  const topicFilter =
    input.setupMode === "mixed"
      ? input.topics.length > 0
        ? { in: input.topics }
        : undefined
      : input.setupMode === "topic-wise"
        ? { in: useTopics }
        : input.topics.length > 0
          ? { in: input.topics }
          : undefined;

  const whereBase = {
    subject: ups,
    isActive: true,
    ...(yearFilter ? { year: yearFilter } : {}),
    ...(topicFilter ? { topic: topicFilter } : {}),
  };

  let attempted = new Set<string>();
  if (input.excludeAttempted) {
    const prev = await prisma.userAttempt.findMany({
      where: { userId: input.userId, question: { subject: ups } },
      distinct: ["questionId"],
      select: { questionId: true },
    });
    attempted = new Set(prev.map((p) => p.questionId));
  }

  const light = await prisma.question.findMany({
    where: whereBase,
    select: { id: true, difficulty: true, topic: true, year: true },
  });

  let pool = light.filter((r) => isPyqDifficulty(r.difficulty) && !attempted.has(r.id));
  if (pool.length < input.count) {
    pool = light.filter((r) => isPyqDifficulty(r.difficulty));
  }

  if (pool.length === 0) {
    return {
      ok: false,
      error:
        "No questions match these filters. Ask an admin to add PYQs or widen filters.",
    };
  }

  const target = Math.min(input.count, pool.length);
  const alloc = allocateDifficultyCounts(target, input.difficulty);

  const buckets: Record<PyqDifficulty, LightRow[]> = {
    easy: [],
    medium: [],
    hard: [],
  };
  for (const row of pool) {
    if (!isPyqDifficulty(row.difficulty)) continue;
    buckets[row.difficulty].push(row);
  }
  for (const k of DIFF_ORDER) {
    shuffleInPlace(buckets[k]);
  }

  const chosen: LightRow[] = [];
  const chosenIds = new Set<string>();

  if (input.difficulty === "mixed") {
    for (const diff of DIFF_ORDER) {
      const need = alloc[diff];
      const picked = pickFromBucket(buckets[diff], need, chosenIds);
      for (const p of picked) {
        chosen.push(p);
        chosenIds.add(p.id);
      }
    }
    let deficit = target - chosen.length;
    if (deficit > 0) {
      const remainder = pool.filter((p) => !chosenIds.has(p.id));
      shuffleInPlace(remainder);
      for (const p of remainder) {
        if (deficit <= 0) break;
        chosen.push(p);
        chosenIds.add(p.id);
        deficit -= 1;
      }
    }
  } else {
    const diff = input.difficulty;
    const picked = pickFromBucket(buckets[diff], target, chosenIds);
    chosen.push(...picked);
  }

  let ordered = chosen.slice(0, target);
  if (ordered.length < target) {
    const filler = pool.filter((p) => !chosenIds.has(p.id));
    shuffleInPlace(filler);
    for (const p of filler) {
      if (ordered.length >= target) break;
      ordered.push(p);
      chosenIds.add(p.id);
    }
  }

  ordered = pickRoundRobinByTopic(ordered, ordered.length);
  shuffleInPlace(ordered);

  const ids = ordered.map((r) => r.id);
  const fullRows = await prisma.question.findMany({
    where: { id: { in: ids } },
  });
  const byId = new Map(fullRows.map((r) => [r.id, r]));

  const questions: PyqSessionQuestionPublic[] = [];
  for (const id of ids) {
    const row = byId.get(id);
    if (!row) continue;
    if (!isPyqDifficulty(row.difficulty)) continue;
    const opts = parseOptionsJson(row.options);
    if (!opts) continue;
    const ci = letterToOptionIndex(row.correctAnswer);
    if (ci === null) continue;
    questions.push({
      id: row.id,
      questionText: row.questionText,
      options: opts,
      topic: row.topic,
      year: row.year,
      difficulty: row.difficulty,
    });
  }

  if (questions.length === 0) {
    return { ok: false, error: "Could not assemble a valid question set." };
  }

  return {
    ok: true,
    questions,
    totalCount: questions.length,
  };
}

/** Reattempt / drill: load specific question ids (same subject, active only). */
export async function buildPyqFixedSession(
  subject: PracticeSubjectSlug,
  questionIds: string[],
): Promise<BuildPyqSessionResult> {
  const ups = practiceSlugToUpsSubject(subject);
  const uniq = [...new Set(questionIds)].filter(Boolean).slice(0, 40);
  if (uniq.length === 0) {
    return { ok: false, error: "No questions selected." };
  }

  const rows = await prisma.question.findMany({
    where: { id: { in: uniq }, subject: ups, isActive: true },
  });
  shuffleInPlace(rows);

  const questions: PyqSessionQuestionPublic[] = [];
  for (const row of rows) {
    if (!isPyqDifficulty(row.difficulty)) continue;
    const opts = parseOptionsJson(row.options);
    if (!opts) continue;
    if (letterToOptionIndex(row.correctAnswer) === null) continue;
    questions.push({
      id: row.id,
      questionText: row.questionText,
      options: opts,
      topic: row.topic,
      year: row.year,
      difficulty: row.difficulty,
    });
  }

  if (questions.length === 0) {
    return { ok: false, error: "No valid questions for this reattempt." };
  }

  return { ok: true, questions, totalCount: questions.length };
}
