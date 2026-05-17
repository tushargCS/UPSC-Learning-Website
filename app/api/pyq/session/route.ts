import { badRequest, throwIfNotOk } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireSession } from "@/lib/requireSession";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import type { PyqSessionRequestBody } from "@/lib/pyqSessionTypes";
import { isPyqDifficulty } from "@/lib/pyqMcq";
import { buildPyqFixedSession, buildPyqSession } from "@/services/pyqSessionEngine";

export const dynamic = "force-dynamic";

function isSetupMode(s: unknown): s is "year-wise" | "topic-wise" | "mixed" {
  return s === "year-wise" || s === "topic-wise" || s === "mixed";
}

function isCount(s: unknown): s is 10 | 20 | 30 {
  return s === 10 || s === 20 || s === 30;
}

export const POST = withApiRoute(async (request) => {
  const { userId } = await requireSession();
  const body = await parseJsonBody<PyqSessionRequestBody>(request);

  const subject = body.subject ?? "";
  if (!isPracticeSubjectSlug(subject)) {
    throw badRequest("Invalid subject");
  }

  const slug = subject as PracticeSubjectSlug;

  const reattempt = Array.isArray(body.reattemptQuestionIds)
    ? body.reattemptQuestionIds.filter((x) => typeof x === "string")
    : [];

  if (reattempt.length > 0) {
    const built = await buildPyqFixedSession(slug, reattempt);
    throwIfNotOk(built);
    return jsonOk({
      questions: built.questions,
      totalCount: built.totalCount,
      showTimer: Boolean(body.showTimer),
    });
  }

  if (!isSetupMode(body.setupMode)) {
    throw badRequest("Invalid setupMode");
  }

  const setupMode = body.setupMode;
  const count = body.count ?? 10;
  if (!isCount(count)) {
    throw badRequest("Invalid count");
  }

  const difficulty =
    body.difficulty === undefined || body.difficulty === "mixed"
      ? ("mixed" as const)
      : isPyqDifficulty(body.difficulty)
        ? body.difficulty
        : null;
  if (difficulty === null) {
    throw badRequest("Invalid difficulty");
  }

  const years = Array.isArray(body.years)
    ? body.years.filter((y) => typeof y === "number" && Number.isInteger(y))
    : [];
  const topics = Array.isArray(body.topics)
    ? body.topics.filter((t) => typeof t === "string" && t.trim().length > 0).map((t) => t.trim())
    : [];

  const excludeAttempted = body.excludeAttempted !== false;

  const built = await buildPyqSession({
    subject: slug,
    setupMode,
    years,
    topics,
    count,
    difficulty,
    userId,
    excludeAttempted,
  });

  throwIfNotOk(built);

  return jsonOk({
    questions: built.questions,
    totalCount: built.totalCount,
    showTimer: Boolean(body.showTimer),
  });
}, "[pyq/session POST]");
