import { AppError, badRequest, notFound } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireSession } from "@/lib/requireSession";
import { isPracticeSubjectSlug } from "@/lib/practiceTypes";
import {
  createTestSession,
  extendTestSession,
  getTestSession,
} from "@/services/testSessionService";

export const POST = withApiRoute(async (request) => {
  const { userId } = await requireSession();
  const body = await parseJsonBody<{ subject?: string; sessionId?: string; action?: string }>(
    request,
  );

  const subject = body.subject ?? "";
  if (!isPracticeSubjectSlug(subject)) {
    throw badRequest("Invalid subject");
  }

  if (body.action === "extend" && body.sessionId) {
    const result = await extendTestSession(body.sessionId, userId);
    if (!result.ok) {
      throw badRequest(result.error);
    }
    return jsonOk(result.session);
  }

  const result = await createTestSession(userId, subject);
  if (!result.ok) {
    const status = result.error.includes("not configured") ? 503 : 400;
    throw new AppError(result.error, status);
  }

  return jsonOk(result.session);
}, "[test/session POST]");

export const GET = withApiRoute(async (request) => {
  const { userId } = await requireSession();

  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("sessionId")?.trim();
  if (!sessionId) {
    throw badRequest("sessionId required");
  }

  const result = await getTestSession(sessionId, userId);
  if (!result.ok) {
    throw notFound(result.error);
  }

  return jsonOk(result.session);
}, "[test/session GET]");
