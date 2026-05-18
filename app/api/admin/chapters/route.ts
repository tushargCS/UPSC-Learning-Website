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
import { requireSubjectIdFromSlug } from "@/lib/subjectScope";
import { prisma } from "@/db/prisma";

export const POST = withApiRoute(async (request) => {
  await requireLearnAdmin();
  const body = await parseJsonBody<Record<string, unknown>>(request);

  const subjectRaw = typeof body.subject === "string" ? body.subject : "";
  const { subject, subjectId } = await requireSubjectIdFromSlug(subjectRaw);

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
      subject,
      subjectId: created.subjectId,
      title: created.title,
      description: created.description,
      sortOrder: created.sortOrder,
    },
  });
}, "[admin/chapters POST]");
