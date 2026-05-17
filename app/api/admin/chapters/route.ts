import { badRequest } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireLearnAdmin } from "@/lib/requireLearnAdmin";
import { uniqueChapterSlug } from "@/lib/learnAdminSlug";
import {
  assertNonEmptyString,
  parseSortOrder,
} from "@/lib/learnAdminValidation";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import { prisma } from "@/db/prisma";
import { ensureSubjectsSeeded, practiceSlugToSubjectId } from "@/services/subjectSeed";

export const POST = withApiRoute(async (request) => {
  await requireLearnAdmin();
  await ensureSubjectsSeeded();
  const body = await parseJsonBody<Record<string, unknown>>(request);

  const subjectRaw = body.subject;
  if (typeof subjectRaw !== "string" || !isPracticeSubjectSlug(subjectRaw)) {
    throw badRequest("subject must be one of: polity, history, economy");
  }

  const subjectId = practiceSlugToSubjectId(subjectRaw as PracticeSubjectSlug);
  if (!subjectId) {
    throw badRequest("Could not resolve subject");
  }

  const title = assertNonEmptyString(body.title, "title");
  const description = typeof body.description === "string" ? body.description : "";
  const sortOrder = parseSortOrder(body.sortOrder, "sortOrder");

  const slugSource =
    typeof body.slug === "string" && body.slug.trim().length > 0 ? body.slug : title;
  const slug = await uniqueChapterSlug(subjectId, slugSource);

  const created = await prisma.learnChapter.create({
    data: {
      subjectId,
      slug,
      title,
      description,
      sortOrder,
    },
  });

  return jsonOk({
    chapter: {
      id: created.id,
      slug: created.slug,
      subjectId: created.subjectId,
      title: created.title,
      description: created.description,
      sortOrder: created.sortOrder,
    },
  });
}, "[admin/chapters POST]");
