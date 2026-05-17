import { badRequest } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireSession } from "@/lib/requireSession";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import {
  fetchTopicProgressMap,
  upsertTopicProgress,
} from "@/services/learnProgressService";
import { isTopicProgressStatus, type TopicProgressStatus } from "@/lib/topicProgressStatus";

export const dynamic = "force-dynamic";

export const GET = withApiRoute(async (request) => {
  const { userId } = await requireSession();

  const { searchParams } = new URL(request.url);
  const subject = searchParams.get("subject") ?? "";
  if (!isPracticeSubjectSlug(subject)) {
    throw badRequest("Invalid subject");
  }

  const progress = await fetchTopicProgressMap(userId, subject as PracticeSubjectSlug);
  return jsonOk({ progress });
}, "[learn/progress GET]");

type PatchBody = {
  subject?: string;
  topicId?: string;
  status?: string;
};

export const PATCH = withApiRoute(async (request) => {
  const { userId } = await requireSession();
  const body = await parseJsonBody<PatchBody>(request);

  const subject = body.subject ?? "";
  const topicId = typeof body.topicId === "string" ? body.topicId.trim() : "";
  const status = body.status ?? "";

  if (!isPracticeSubjectSlug(subject)) {
    throw badRequest("Invalid subject");
  }
  if (!topicId) {
    throw badRequest("Missing topicId");
  }
  if (!isTopicProgressStatus(status)) {
    throw badRequest("Invalid status");
  }

  await upsertTopicProgress(
    userId,
    subject as PracticeSubjectSlug,
    topicId,
    status as TopicProgressStatus,
  );
  return jsonOk({ ok: true });
}, "[learn/progress PATCH]");
