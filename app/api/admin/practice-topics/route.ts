import { badRequest } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireLearnAdmin } from "@/lib/requireLearnAdmin";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import { createPracticeTopic, listPracticeTopics } from "@/services/practiceScopeService";

export const dynamic = "force-dynamic";

export const GET = withApiRoute(async (request) => {
  await requireLearnAdmin();

  const subject = new URL(request.url).searchParams.get("subject") ?? "";
  if (!isPracticeSubjectSlug(subject)) {
    throw badRequest("Invalid subject");
  }

  const topics = await listPracticeTopics(subject as PracticeSubjectSlug);
  return jsonOk({ topics });
}, "[admin/practice-topics GET]");

export const POST = withApiRoute(async (request) => {
  await requireLearnAdmin();
  const body = await parseJsonBody<{ subject?: string; name?: string; sortOrder?: number }>(
    request,
  );

  const subject = body.subject ?? "";
  const name = (body.name ?? "").trim();
  if (!isPracticeSubjectSlug(subject)) {
    throw badRequest("Invalid subject");
  }
  if (!name) {
    throw badRequest("Name is required");
  }

  const topic = await createPracticeTopic(
    subject as PracticeSubjectSlug,
    name,
    typeof body.sortOrder === "number" ? body.sortOrder : 0,
  );
  return jsonOk({ topic });
}, "[admin/practice-topics POST]");
