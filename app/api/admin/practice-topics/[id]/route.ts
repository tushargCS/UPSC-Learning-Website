import { badRequest } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { requireSubjectFromBody, requireSubjectQueryParam } from "@/lib/adminSubjectRequest";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireLearnAdmin } from "@/lib/requireLearnAdmin";
import { assertPracticeTopicBelongsToSubject } from "@/lib/subjectScope";
import { deletePracticeTopic, updatePracticeTopic } from "@/services/practiceScopeService";

export const dynamic = "force-dynamic";

type RouteCtx = { params: Promise<{ id: string }> };

export const PUT = withApiRoute<RouteCtx>(async (request, { params }) => {
  await requireLearnAdmin();

  const { id: idRaw } = await params;
  const id = Number(idRaw);
  if (!Number.isInteger(id) || id < 1) {
    throw badRequest("Invalid id");
  }

  const body = await parseJsonBody<{ subject?: string; name?: string; sortOrder?: number }>(request);
  const subject = requireSubjectFromBody(body);
  await assertPracticeTopicBelongsToSubject(id, subject);

  const topic = await updatePracticeTopic(id, {
    name: body.name,
    sortOrder: body.sortOrder,
  });
  return jsonOk({ topic });
}, "[admin/practice-topics PUT]");

export const DELETE = withApiRoute<RouteCtx>(async (request, { params }) => {
  await requireLearnAdmin();

  const { id: idRaw } = await params;
  const id = Number(idRaw);
  if (!Number.isInteger(id) || id < 1) {
    throw badRequest("Invalid id");
  }

  const subject = requireSubjectQueryParam(request);
  await assertPracticeTopicBelongsToSubject(id, subject);
  await deletePracticeTopic(id);
  return jsonOk({ ok: true });
}, "[admin/practice-topics DELETE]");
