import { badRequest } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireLearnAdmin } from "@/lib/requireLearnAdmin";
import { uniqueLessonSlug } from "@/lib/learnAdminSlug";
import {
  assertNonEmptyString,
  parseOptionalVideoUrl,
  parseParagraphsArray,
  parseSortOrder,
} from "@/lib/learnAdminValidation";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import { assertLearnChapterBelongsToSubject } from "@/lib/subjectScope";
import { prisma } from "@/db/prisma";

export const POST = withApiRoute(async (request) => {
  await requireLearnAdmin();
  const body = await parseJsonBody<Record<string, unknown>>(request);

  const subjectRaw = body.subject;
  if (typeof subjectRaw !== "string" || !isPracticeSubjectSlug(subjectRaw)) {
    throw badRequest("subject must be one of: polity, history, economy");
  }
  const subject = subjectRaw as PracticeSubjectSlug;

  const chapterIdRaw = body.chapterId;
  const chapterId =
    typeof chapterIdRaw === "number" && Number.isInteger(chapterIdRaw)
      ? chapterIdRaw
      : typeof chapterIdRaw === "string" && chapterIdRaw.trim() !== ""
        ? Number(chapterIdRaw)
        : NaN;
  if (!Number.isInteger(chapterId) || chapterId < 1) {
    throw badRequest("chapterId must be a positive integer (database id of the chapter)");
  }

  await assertLearnChapterBelongsToSubject(chapterId, subject);

  const title = assertNonEmptyString(body.title, "title");
  const headline = assertNonEmptyString(body.headline, "headline");
  const paragraphs = parseParagraphsArray(body.paragraphs);
  const sortOrder = parseSortOrder(body.sortOrder, "sortOrder");
  const videoUrl = parseOptionalVideoUrl(body.videoUrl);

  const durationMin =
    body.durationMin !== undefined ? parseSortOrder(body.durationMin, "durationMin") : 0;
  if (durationMin < 0) {
    throw badRequest("durationMin must be >= 0");
  }

  const slugSource =
    typeof body.slug === "string" && body.slug.trim().length > 0 ? body.slug : title;
  const slug = await uniqueLessonSlug(chapterId, slugSource);

  const created = await prisma.learnLesson.create({
    data: {
      chapterId,
      slug,
      title,
      headline,
      durationMin,
      paragraphs: JSON.stringify(paragraphs),
      videoUrl,
      callouts: null,
      sortOrder,
    },
  });

  return jsonOk({
    lesson: {
      id: created.id,
      slug: created.slug,
      chapterId: created.chapterId,
      title: created.title,
      headline: created.headline,
      durationMin: created.durationMin,
      videoUrl: created.videoUrl,
      paragraphs,
      sortOrder: created.sortOrder,
    },
  });
}, "[admin/lessons POST]");
