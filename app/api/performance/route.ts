import { AppError, badRequest } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireSession } from "@/lib/requireSession";
import { SELECTOR_SUBJECTS, type SelectorSubject } from "@/models/selectorSubject";
import {
  fetchPerformanceByUserId,
  saveTestPerformance,
  type SaveAttemptAnswerInput,
} from "@/services/performanceService";

function isSelectorSubject(s: string): s is SelectorSubject {
  return (SELECTOR_SUBJECTS as readonly string[]).includes(s);
}

export const GET = withApiRoute(async (request) => {
  const { userId } = await requireSession();

  const { searchParams } = new URL(request.url);
  const subject = searchParams.get("subject") ?? "";
  const tz = searchParams.get("tz")?.trim() || "UTC";
  const activity = searchParams.get("activity");
  const activityFilter =
    activity === "Test" || activity === "Practice" ? activity : undefined;

  if (!isSelectorSubject(subject)) {
    throw badRequest("Invalid subject");
  }

  const byDate = await fetchPerformanceByUserId(userId, subject, tz, activityFilter);
  return jsonOk({ byDate });
}, "[performance GET]");

type PerformancePostBody = {
  subjectName?: string;
  score?: number;
  totalQuestions?: number;
  activityType?: string;
  answers?: SaveAttemptAnswerInput[];
};

export const POST = withApiRoute(async (request) => {
  const { userId } = await requireSession();
  const body = await parseJsonBody<PerformancePostBody>(request);

  const subjectName = body.subjectName;
  const score = typeof body.score === "number" ? body.score : NaN;
  const totalQuestions =
    typeof body.totalQuestions === "number" ? body.totalQuestions : NaN;
  const activityType =
    body.activityType === "Test" ? "Test" : ("Practice" as const);
  const answers = Array.isArray(body.answers) ? body.answers : [];

  if (activityType === "Test" && answers.length === 0) {
    throw badRequest("Answers are required");
  }

  if (!subjectName || !isSelectorSubject(subjectName)) {
    throw badRequest("Invalid subject");
  }

  if (!Number.isFinite(score) || !Number.isFinite(totalQuestions)) {
    throw badRequest("Invalid score");
  }

  if (totalQuestions < 1 || totalQuestions > 1000) {
    throw badRequest("Invalid totalQuestions");
  }

  if (score < 0 || score > totalQuestions) {
    throw badRequest("Invalid score");
  }

  for (const a of answers) {
    if (
      typeof a.bankQuestionId !== "number" ||
      !Number.isInteger(a.bankQuestionId) ||
      a.bankQuestionId < 1 ||
      (a.selectedIndex !== null &&
        a.selectedIndex !== undefined &&
        (typeof a.selectedIndex !== "number" ||
          !Number.isInteger(a.selectedIndex) ||
          a.selectedIndex < 0 ||
          a.selectedIndex > 3))
    ) {
      throw badRequest("Invalid answer payload");
    }
  }

  const result = await saveTestPerformance({
    userId,
    subjectName,
    score,
    totalQuestions,
    activityType,
    answers,
  });

  if (!result.ok) {
    const status =
      result.error === "Unauthorized" || result.error === "Invalid or mismatched question ids"
        ? 400
        : 500;
    throw new AppError(result.error, status);
  }

  return jsonOk({ ok: true });
}, "[performance POST]");
