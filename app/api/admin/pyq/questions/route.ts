import { badRequest, throwIfNotOk } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireLearnAdmin } from "@/lib/requireLearnAdmin";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import {
  createPyqQuestion,
  listPyqQuestions,
  type PyqQuestionWriteInput,
} from "@/services/pyqQuestionAdminService";

export const dynamic = "force-dynamic";

export const GET = withApiRoute(async (request) => {
  await requireLearnAdmin();

  const subject = new URL(request.url).searchParams.get("subject") ?? "";
  if (!isPracticeSubjectSlug(subject)) {
    throw badRequest("Invalid subject");
  }

  const questions = await listPyqQuestions(subject as PracticeSubjectSlug);
  return jsonOk({ questions });
}, "[admin/pyq/questions GET]");

export const POST = withApiRoute(async (request) => {
  await requireLearnAdmin();
  const body = await parseJsonBody<PyqQuestionWriteInput>(request);

  const res = await createPyqQuestion(body);
  throwIfNotOk(res);

  return jsonOk({ id: res.id });
}, "[admin/pyq/questions POST]");
