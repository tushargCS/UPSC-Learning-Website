import { badRequest } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import {
  listPracticeChapters,
  listPracticeTopics,
} from "@/services/practiceScopeService";

export const dynamic = "force-dynamic";

export const GET = withApiRoute(async (request) => {
  const { searchParams } = new URL(request.url);
  const subject = searchParams.get("subject") ?? "";
  const type = searchParams.get("type") ?? "";

  if (!isPracticeSubjectSlug(subject)) {
    throw badRequest("Invalid subject");
  }

  const slug = subject as PracticeSubjectSlug;

  if (type === "topics") {
    const topics = await listPracticeTopics(slug);
    return jsonOk({ topics });
  }

  if (type === "chapters") {
    const chapters = await listPracticeChapters(slug);
    return jsonOk({ chapters });
  }

  throw badRequest("Invalid type (use topics or chapters)");
}, "[practice/scopes GET]");
