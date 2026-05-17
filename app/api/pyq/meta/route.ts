import { badRequest } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import { fetchPyqMeta } from "@/services/pyqSessionEngine";

export const dynamic = "force-dynamic";

export const GET = withApiRoute(async (request) => {
  const { searchParams } = new URL(request.url);
  const subject = searchParams.get("subject") ?? "";
  if (!isPracticeSubjectSlug(subject)) {
    throw badRequest("Invalid subject");
  }
  const meta = await fetchPyqMeta(subject as PracticeSubjectSlug);
  return jsonOk(meta);
}, "[pyq/meta GET]");
