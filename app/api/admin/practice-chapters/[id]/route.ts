import { badRequest } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireLearnAdmin } from "@/lib/requireLearnAdmin";
import { deletePracticeChapter, updatePracticeChapter } from "@/services/practiceScopeService";

export const dynamic = "force-dynamic";

type RouteCtx = { params: Promise<{ id: string }> };

export const PUT = withApiRoute<RouteCtx>(async (request, { params }) => {
  await requireLearnAdmin();

  const { id: idRaw } = await params;
  const id = Number(idRaw);
  if (!Number.isInteger(id) || id < 1) {
    throw badRequest("Invalid id");
  }

  const body = await parseJsonBody<{ name?: string; sortOrder?: number }>(request);

  const chapter = await updatePracticeChapter(id, {
    name: body.name,
    sortOrder: body.sortOrder,
  });
  return jsonOk({ chapter });
}, "[admin/practice-chapters PUT]");

export const DELETE = withApiRoute<RouteCtx>(async (_request, { params }) => {
  await requireLearnAdmin();

  const { id: idRaw } = await params;
  const id = Number(idRaw);
  if (!Number.isInteger(id) || id < 1) {
    throw badRequest("Invalid id");
  }

  await deletePracticeChapter(id);
  return jsonOk({ ok: true });
}, "[admin/practice-chapters DELETE]");
