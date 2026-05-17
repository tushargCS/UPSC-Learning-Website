import { badRequest, throwIfNotOk } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireLearnAdmin } from "@/lib/requireLearnAdmin";
import {
  deletePracticeBankQuestion,
  updatePracticeBankQuestion,
  type PracticeBankWriteInput,
} from "@/services/practiceBankAdminService";

export const dynamic = "force-dynamic";

type RouteCtx = { params: Promise<{ id: string }> };

export const PUT = withApiRoute<RouteCtx>(async (request, { params }) => {
  await requireLearnAdmin();

  const { id: rawId } = await params;
  const id = Number.parseInt(rawId, 10);
  if (!Number.isInteger(id) || id < 1) {
    throw badRequest("Invalid id");
  }

  const body = await parseJsonBody<Partial<PracticeBankWriteInput>>(request);

  const res = await updatePracticeBankQuestion(id, body);
  throwIfNotOk(res);

  return jsonOk({ ok: true });
}, "[admin/practice-bank PUT]");

export const DELETE = withApiRoute<RouteCtx>(async (_request, { params }) => {
  await requireLearnAdmin();

  const { id: rawId } = await params;
  const id = Number.parseInt(rawId, 10);
  if (!Number.isInteger(id) || id < 1) {
    throw badRequest("Invalid id");
  }

  const res = await deletePracticeBankQuestion(id);
  throwIfNotOk(res);

  return jsonOk({ ok: true });
}, "[admin/practice-bank DELETE]");
