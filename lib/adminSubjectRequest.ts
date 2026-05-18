import "server-only";
import { badRequest } from "@/lib/errors";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";

export function requireSubjectQueryParam(request: Request): PracticeSubjectSlug {
  const raw = new URL(request.url).searchParams.get("subject");
  if (!raw || !isPracticeSubjectSlug(raw)) {
    throw badRequest("subject query param is required (polity, history, or economy)");
  }
  return raw;
}

export function requireSubjectFromBody(
  body: Record<string, unknown>,
  field = "subject",
): PracticeSubjectSlug {
  const raw = body[field];
  if (typeof raw !== "string" || !isPracticeSubjectSlug(raw)) {
    throw badRequest(`${field} must be one of: polity, history, economy`);
  }
  return raw;
}
