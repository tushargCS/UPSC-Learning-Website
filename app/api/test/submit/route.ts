import { AppError, badRequest } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireSession } from "@/lib/requireSession";
import { isPracticeSubjectSlug } from "@/lib/practiceTypes";
import { practiceSubjectToSelector } from "@/lib/practiceSubjectMap";
import { submitTestAttempt } from "@/services/testSubmitService";

type SubmitBody = {
  sessionId?: string;
  subject?: string;
  answers?: (number | null)[];
  markedForReview?: boolean[];
  timeTakenSeconds?: number;
};

export const POST = withApiRoute(async (request) => {
  const { userId } = await requireSession();
  const body = await parseJsonBody<SubmitBody>(request);

  const subject = body.subject ?? "";
  const sessionId = body.sessionId?.trim();
  if (!sessionId || !isPracticeSubjectSlug(subject)) {
    throw badRequest("Invalid session or subject");
  }

  if (!Array.isArray(body.answers)) {
    throw badRequest("answers required");
  }

  const timeTakenSeconds =
    typeof body.timeTakenSeconds === "number" && Number.isFinite(body.timeTakenSeconds)
      ? body.timeTakenSeconds
      : 0;

  const markedForReview = Array.isArray(body.markedForReview)
    ? body.markedForReview
    : body.answers.map(() => false);

  const result = await submitTestAttempt({
    userId,
    sessionId,
    subject,
    subjectName: practiceSubjectToSelector(subject),
    answers: body.answers,
    markedForReview,
    timeTakenSeconds,
  });

  if (!result.ok) {
    throw new AppError(result.error, 500);
  }

  return jsonOk(result.result);
}, "[test/submit POST]");
