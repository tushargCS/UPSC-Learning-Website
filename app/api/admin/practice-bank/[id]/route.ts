import { badRequest, throwIfNotOk } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { requireSubjectFromBody, requireSubjectQueryParam } from "@/lib/adminSubjectRequest";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireLearnAdmin } from "@/lib/requireLearnAdmin";
import { isPracticeBankAdminMode } from "@/lib/practiceBankAdminTypes";
import {
  assertBankChapterIdForSubject,
  assertBankQuestionBelongsToSubject,
  assertBankTopicIdForSubject,
} from "@/lib/subjectScope";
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

  const body = await parseJsonBody<
    Partial<PracticeBankWriteInput> & { subject?: string; mode?: string }
  >(request);
  const subject = requireSubjectFromBody(body);
  const modeRaw = body.mode ?? new URL(request.url).searchParams.get("mode") ?? "";
  if (!isPracticeBankAdminMode(modeRaw)) {
    throw badRequest("mode query or body is required (topic-wise or chapter-wise)");
  }
  await assertBankQuestionBelongsToSubject(id, subject, modeRaw);
  if (modeRaw === "topic-wise" && body.topicId) {
    await assertBankTopicIdForSubject(body.topicId, subject);
  }
  if (modeRaw === "chapter-wise" && body.chapterSlug) {
    await assertBankChapterIdForSubject(body.chapterSlug, subject);
  }

  const res = await updatePracticeBankQuestion(id, body);
  throwIfNotOk(res);

  return jsonOk({ ok: true });
}, "[admin/practice-bank PUT]");

export const DELETE = withApiRoute<RouteCtx>(async (request, { params }) => {
  await requireLearnAdmin();

  const { id: rawId } = await params;
  const id = Number.parseInt(rawId, 10);
  if (!Number.isInteger(id) || id < 1) {
    throw badRequest("Invalid id");
  }

  const subject = requireSubjectQueryParam(request);
  const modeRaw = new URL(request.url).searchParams.get("mode") ?? "";
  if (!isPracticeBankAdminMode(modeRaw)) {
    throw badRequest("mode query param is required (topic-wise or chapter-wise)");
  }
  await assertBankQuestionBelongsToSubject(id, subject, modeRaw);

  const res = await deletePracticeBankQuestion(id);
  throwIfNotOk(res);

  return jsonOk({ ok: true });
}, "[admin/practice-bank DELETE]");
