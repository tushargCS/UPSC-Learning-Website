import { badRequest, throwIfNotOk } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireLearnAdmin } from "@/lib/requireLearnAdmin";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import { isPracticeBankAdminMode } from "@/lib/practiceBankAdminTypes";
import {
  assertBankChapterIdForSubject,
  assertBankTopicIdForSubject,
} from "@/lib/subjectScope";
import {
  createPracticeBankQuestion,
  listPracticeBankForAdmin,
  type PracticeBankWriteInput,
} from "@/services/practiceBankAdminService";

export const dynamic = "force-dynamic";

export const GET = withApiRoute(async (request) => {
  await requireLearnAdmin();

  const { searchParams } = new URL(request.url);
  const subject = searchParams.get("subject") ?? "";
  const mode = searchParams.get("mode") ?? "";

  if (!isPracticeSubjectSlug(subject)) {
    throw badRequest("Invalid subject");
  }
  if (!isPracticeBankAdminMode(mode)) {
    throw badRequest("Invalid mode (use topic-wise or chapter-wise only)");
  }

  const questions = await listPracticeBankForAdmin(subject as PracticeSubjectSlug, mode);
  return jsonOk({ questions });
}, "[admin/practice-bank GET]");

export const POST = withApiRoute(async (request) => {
  await requireLearnAdmin();
  const body = await parseJsonBody<{
    subject?: string;
    mode?: string;
    prompt?: string;
    options?: string[];
    correctIndex?: number;
    explanation?: string | null;
    topicId?: string | null;
    chapterSlug?: string | null;
  }>(request);

  if (!isPracticeSubjectSlug(body.subject ?? "")) {
    throw badRequest("Invalid subject");
  }
  if (!isPracticeBankAdminMode(body.mode ?? "")) {
    throw badRequest("Invalid mode (use topic-wise or chapter-wise only)");
  }

  const opts = body.options;
  if (!Array.isArray(opts) || opts.length !== 4) {
    throw badRequest("options must be an array of four strings");
  }
  const write: PracticeBankWriteInput = {
    prompt: typeof body.prompt === "string" ? body.prompt : "",
    options: opts as [string, string, string, string],
    correctIndex: typeof body.correctIndex === "number" ? body.correctIndex : NaN,
    explanation: body.explanation,
    topicId: body.topicId,
    chapterSlug: body.chapterSlug,
  };

  const subject = body.subject as PracticeSubjectSlug;
  const mode = body.mode as "topic-wise" | "chapter-wise";
  if (mode === "topic-wise" && write.topicId) {
    await assertBankTopicIdForSubject(write.topicId, subject);
  }
  if (mode === "chapter-wise" && write.chapterSlug) {
    await assertBankChapterIdForSubject(write.chapterSlug, subject);
  }

  const res = await createPracticeBankQuestion(subject, mode, write);
  throwIfNotOk(res);

  return jsonOk({ id: res.id });
}, "[admin/practice-bank POST]");
