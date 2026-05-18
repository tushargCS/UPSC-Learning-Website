import { badRequest, notFound } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireLearnAdmin } from "@/lib/requireLearnAdmin";
import {
  assertNonEmptyString,
  parseOptionalVideoUrl,
  parseParagraphsArray,
  parseSortOrder,
} from "@/lib/learnAdminValidation";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import { assertLearnLessonBelongsToSubject } from "@/lib/subjectScope";
import { prisma } from "@/db/prisma";

type RouteCtx = { params: Promise<{ id: string }> };

function parseLessonId(idParam: string): number | null {
  const n = Number(idParam);
  if (!Number.isInteger(n) || n < 1) return null;
  return n;
}

function parseParagraphsJson(raw: string): string[] {
  try {
    const v = JSON.parse(raw) as unknown;
    if (!Array.isArray(v)) return [];
    return v.map(String);
  } catch {
    return [];
  }
}

function lessonResponse(lesson: {
  id: number;
  slug: string;
  chapterId: number;
  title: string;
  headline: string;
  durationMin: number;
  videoUrl: string | null;
  paragraphs: string;
  sortOrder: number;
}) {
  return {
    id: lesson.id,
    slug: lesson.slug,
    chapterId: lesson.chapterId,
    title: lesson.title,
    headline: lesson.headline,
    durationMin: lesson.durationMin,
    videoUrl: lesson.videoUrl,
    paragraphs: parseParagraphsJson(lesson.paragraphs),
    sortOrder: lesson.sortOrder,
  };
}

export const PUT = withApiRoute<RouteCtx>(async (request, { params }) => {
  await requireLearnAdmin();

  const { id: idParam } = await params;
  const lessonId = parseLessonId(idParam);
  if (lessonId === null) {
    throw badRequest("Invalid lesson id");
  }

  const body = await parseJsonBody<Record<string, unknown>>(request);

  const subjectRaw = body.subject;
  if (typeof subjectRaw !== "string" || !isPracticeSubjectSlug(subjectRaw)) {
    throw badRequest("subject must be one of: polity, history, economy");
  }
  const subject = subjectRaw as PracticeSubjectSlug;

  const existing = await assertLearnLessonBelongsToSubject(lessonId, subject);

  const title =
    body.title !== undefined ? assertNonEmptyString(body.title, "title") : existing.title;
  const headline =
    body.headline !== undefined
      ? assertNonEmptyString(body.headline, "headline")
      : existing.headline;
  const paragraphs =
    body.paragraphs !== undefined
      ? parseParagraphsArray(body.paragraphs)
      : parseParagraphsJson(existing.paragraphs);
  const sortOrder =
    body.sortOrder !== undefined
      ? parseSortOrder(body.sortOrder, "sortOrder")
      : existing.sortOrder;

  let videoUrl = existing.videoUrl;
  if (body.videoUrl !== undefined) {
    videoUrl = parseOptionalVideoUrl(body.videoUrl);
  }

  const updated = await prisma.learnLesson.update({
    where: { id: lessonId },
    data: {
      title,
      headline,
      paragraphs: JSON.stringify(paragraphs),
      videoUrl,
      sortOrder,
    },
  });

  return jsonOk({ lesson: lessonResponse(updated) });
}, "[admin/lessons PUT]");

export const DELETE = withApiRoute<RouteCtx>(async (request, { params }) => {
  await requireLearnAdmin();

  const { id: idParam } = await params;
  const lessonId = parseLessonId(idParam);
  if (lessonId === null) {
    throw badRequest("Invalid lesson id");
  }

  const subjectParam = new URL(request.url).searchParams.get("subject") ?? "";
  if (!isPracticeSubjectSlug(subjectParam)) {
    throw badRequest("subject query param is required (polity, history, or economy)");
  }

  await assertLearnLessonBelongsToSubject(lessonId, subjectParam as PracticeSubjectSlug);

  const row = await prisma.learnLesson.findUnique({ where: { id: lessonId } });
  if (!row) {
    throw notFound("Lesson not found");
  }

  await prisma.learnLesson.delete({ where: { id: lessonId } });
  return jsonOk({ ok: true });
}, "[admin/lessons DELETE]");
