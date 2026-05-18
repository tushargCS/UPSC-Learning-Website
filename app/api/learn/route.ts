import { badRequest, serviceUnavailable } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import { getCachedLearnCurriculum } from "@/services/learnCurriculumCache";

export const GET = withApiRoute(async (request) => {
  const { searchParams } = new URL(request.url);
  const subject = searchParams.get("subject") ?? "";
  if (!isPracticeSubjectSlug(subject)) {
    throw badRequest("Invalid subject");
  }

  const chapters = await getCachedLearnCurriculum(subject as PracticeSubjectSlug);
  if (chapters.length === 0) {
    throw serviceUnavailable(
      "No learn content in database. From the project root run: npm run db:setup (or npm run db:seed after push).",
    );
  }

  return jsonOk({ chapters });
}, "[learn GET]");
