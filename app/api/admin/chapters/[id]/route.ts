import { badRequest } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { requireSubjectFromBody, requireSubjectQueryParam } from "@/lib/adminSubjectRequest";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireLearnAdmin } from "@/lib/requireLearnAdmin";
import { assertLearnChapterBelongsToSubject } from "@/lib/subjectScope";
import { uniqueChapterSlug } from "@/lib/learnAdminSlug";
import {
  assertNonEmptyString,
  parseSortOrder,
  slugifyTitle,
} from "@/lib/learnAdminValidation";
import { prisma } from "@/db/prisma";

type RouteCtx = { params: Promise<{ id: string }> };

function parseChapterId(idParam: string): number | null {
  const n = Number(idParam);
  if (!Number.isInteger(n) || n < 1) return null;
  return n;
}

export const PUT = withApiRoute<RouteCtx>(async (request, { params }) => {
  await requireLearnAdmin();

  const { id: idParam } = await params;
  const chapterId = parseChapterId(idParam);
  if (chapterId === null) {
    throw badRequest("Invalid chapter id");
  }

  const body = await parseJsonBody<Record<string, unknown>>(request);
  const subject = requireSubjectFromBody(body);
  const existing = await assertLearnChapterBelongsToSubject(chapterId, subject);

  const title =
    body.title !== undefined ? assertNonEmptyString(body.title, "title") : existing.title;

  let description = existing.description;
  if (body.description !== undefined) {
    if (typeof body.description !== "string") {
      throw badRequest("description must be a string");
    }
    description = body.description;
  }
  const sortOrder =
    body.sortOrder !== undefined
      ? parseSortOrder(body.sortOrder, "sortOrder")
      : existing.sortOrder;

  let slug = existing.slug;
  if (body.slug !== undefined) {
    if (typeof body.slug !== "string" || !body.slug.trim()) {
      throw badRequest("slug must be a non-empty string when provided");
    }
    const candidate = slugifyTitle(body.slug);
    const collision = await prisma.learnChapter.findFirst({
      where: {
        subjectId: existing.subjectId,
        slug: candidate,
        NOT: { id: chapterId },
      },
    });
    slug = collision ? await uniqueChapterSlug(existing.subjectId, body.slug) : candidate;
  }

  const updated = await prisma.learnChapter.update({
    where: { id: chapterId },
    data: { title, description, sortOrder, slug },
  });

  return jsonOk({
    chapter: {
      id: updated.id,
      slug: updated.slug,
      subjectId: updated.subjectId,
      title: updated.title,
      description: updated.description,
      sortOrder: updated.sortOrder,
    },
  });
}, "[admin/chapters PUT]");

export const DELETE = withApiRoute<RouteCtx>(async (request, { params }) => {
  await requireLearnAdmin();

  const { id: idParam } = await params;
  const chapterId = parseChapterId(idParam);
  if (chapterId === null) {
    throw badRequest("Invalid chapter id");
  }

  const subject = requireSubjectQueryParam(request);
  await assertLearnChapterBelongsToSubject(chapterId, subject);
  await prisma.learnChapter.delete({ where: { id: chapterId } });
  return jsonOk({ ok: true });
}, "[admin/chapters DELETE]");
