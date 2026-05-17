import { badRequest } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireLearnAdmin } from "@/lib/requireLearnAdmin";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import {
  createPracticeChapter,
  listPracticeChapters,
} from "@/services/practiceScopeService";

export const dynamic = "force-dynamic";

export const GET = withApiRoute(async (request) => {
  await requireLearnAdmin();

  const subject = new URL(request.url).searchParams.get("subject") ?? "";
  if (!isPracticeSubjectSlug(subject)) {
    throw badRequest("Invalid subject");
  }

  const chapters = await listPracticeChapters(subject as PracticeSubjectSlug);
  return jsonOk({ chapters });
}, "[admin/practice-chapters GET]");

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

  const chapter = await createPracticeChapter(
    subject as PracticeSubjectSlug,
    name,
    typeof body.sortOrder === "number" ? body.sortOrder : 0,
  );
  return jsonOk({ chapter });
}, "[admin/practice-chapters POST]");
