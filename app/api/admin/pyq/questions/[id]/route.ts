import { badRequest, notFound, throwIfNotOk } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { requireSubjectFromBody, requireSubjectQueryParam } from "@/lib/adminSubjectRequest";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireLearnAdmin } from "@/lib/requireLearnAdmin";
import { isPracticeSubjectSlug } from "@/lib/practiceTypes";
import { assertPyqQuestionBelongsToSubject } from "@/lib/subjectScope";
import {
  deletePyqQuestion,
  getPyqQuestionForAdmin,
  setPyqQuestionActive,
  updatePyqQuestion,
  type PyqQuestionWriteInput,
} from "@/services/pyqQuestionAdminService";

export const dynamic = "force-dynamic";

type RouteCtx = { params: Promise<{ id: string }> };

export const GET = withApiRoute<RouteCtx>(async (_request, { params }) => {
  await requireLearnAdmin();
  const { id } = await params;

  const row = await getPyqQuestionForAdmin(id);
  if (!row) {
    throw notFound();
  }
  return jsonOk({ question: row });
}, "[admin/pyq/questions/[id] GET]");

export const PUT = withApiRoute<RouteCtx>(async (request, { params }) => {
  await requireLearnAdmin();
  const { id } = await params;
  const body = await parseJsonBody<PyqQuestionWriteInput & { subject?: string }>(request);
  const subject = requireSubjectFromBody(body);
  await assertPyqQuestionBelongsToSubject(id, subject);

  if (
    typeof body.subject === "string" &&
    isPracticeSubjectSlug(body.subject) &&
    body.subject !== subject
  ) {
    throw badRequest(
      `Cannot move PYQ to another subject via edit. Active subject is ${subject}.`,
    );
  }

  const res = await updatePyqQuestion(id, { ...body, subject });
  throwIfNotOk(res);

  return jsonOk({ ok: true });
}, "[admin/pyq/questions/[id] PUT]");

export const PATCH = withApiRoute<RouteCtx>(async (request, { params }) => {
  await requireLearnAdmin();
  const { id } = await params;
  const subject = requireSubjectQueryParam(request);
  await assertPyqQuestionBelongsToSubject(id, subject);

  const body = await parseJsonBody<{ isActive?: boolean }>(request);

  if (typeof body.isActive !== "boolean") {
    throw badRequest("isActive boolean required");
  }

  const res = await setPyqQuestionActive(id, body.isActive);
  throwIfNotOk(res);

  return jsonOk({ ok: true });
}, "[admin/pyq/questions/[id] PATCH]");

export const DELETE = withApiRoute<RouteCtx>(async (request, { params }) => {
  await requireLearnAdmin();
  const { id } = await params;
  const subject = requireSubjectQueryParam(request);
  await assertPyqQuestionBelongsToSubject(id, subject);

  const res = await deletePyqQuestion(id);
  throwIfNotOk(res);

  return jsonOk({ ok: true });
}, "[admin/pyq/questions/[id] DELETE]");
