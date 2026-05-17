import { badRequest } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireLearnAdmin } from "@/lib/requireLearnAdmin";
import { isPracticeBankAdminMode } from "@/lib/practiceBankAdminTypes";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import { importPracticeBankFromCsv } from "@/services/practiceBankCsvImportService";

export const dynamic = "force-dynamic";

export const POST = withApiRoute(async (request) => {
  await requireLearnAdmin();
  const body = await parseJsonBody<{ csv?: string; subject?: string; mode?: string }>(request);

  const csv = typeof body.csv === "string" ? body.csv.trim() : "";
  if (!csv) {
    throw badRequest("csv text is required");
  }

  const defaults: {
    subject?: PracticeSubjectSlug;
    mode?: "topic-wise" | "chapter-wise";
  } = {};

  if (body.subject) {
    if (!isPracticeSubjectSlug(body.subject)) {
      throw badRequest("Invalid subject");
    }
    defaults.subject = body.subject;
  }
  if (body.mode) {
    if (!isPracticeBankAdminMode(body.mode)) {
      throw badRequest("Invalid mode (use topic-wise or chapter-wise)");
    }
    defaults.mode = body.mode;
  }

  const result = await importPracticeBankFromCsv(csv, defaults);
  return jsonOk(result);
}, "[admin/practice-bank/import POST]");
