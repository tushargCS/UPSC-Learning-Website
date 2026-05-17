import { badRequest } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireLearnAdmin } from "@/lib/requireLearnAdmin";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import { importPyqFromCsv } from "@/services/pyqCsvImportService";

export const dynamic = "force-dynamic";

export const POST = withApiRoute(async (request) => {
  await requireLearnAdmin();
  const body = await parseJsonBody<{ csv?: string; subject?: string }>(request);

  const csv = typeof body.csv === "string" ? body.csv.trim() : "";
  if (!csv) {
    throw badRequest("csv text is required");
  }

  const defaults: { subject?: PracticeSubjectSlug } = {};
  if (body.subject) {
    if (!isPracticeSubjectSlug(body.subject)) {
      throw badRequest("Invalid subject");
    }
    defaults.subject = body.subject;
  }

  const result = await importPyqFromCsv(csv, defaults);
  return jsonOk(result);
}, "[admin/pyq/questions/import POST]");
