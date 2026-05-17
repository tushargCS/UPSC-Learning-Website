import "server-only";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import type { LearnChapter, LearnLesson, LessonCallout } from "@/lib/learnCurriculum";
import { prisma } from "@/db/prisma";
import { ensureSubjectsSeeded, practiceSlugToSubjectId } from "@/services/subjectSeed";

function parseParagraphs(raw: string): string[] {
  try {
    const v = JSON.parse(raw) as unknown;
    if (!Array.isArray(v)) return [];
    return v.map(String);
  } catch {
    return [];
  }
}

function parseCallouts(raw: string | null | undefined): LessonCallout[] | undefined {
  if (!raw) return undefined;
  try {
    const v = JSON.parse(raw) as unknown;
    if (!Array.isArray(v)) return undefined;
    const out: LessonCallout[] = [];
    for (const item of v) {
      if (!item || typeof item !== "object") continue;
      const o = item as Record<string, unknown>;
      const variant = o.variant;
      const title = o.title;
      const body = o.body;
      if (
        (variant === "exam_tip" || variant === "important" || variant === "example") &&
        typeof title === "string" &&
        typeof body === "string"
      ) {
        out.push({ variant, title, body });
      }
    }
    return out.length ? out : undefined;
  } catch {
    return undefined;
  }
}

/** Lesson slugs under a chapter (for chapter-wise hybrid bank filtering). */
export async function getLessonSlugsForChapterSlug(
  subject: PracticeSubjectSlug,
  chapterSlug: string,
): Promise<string[]> {
  await ensureSubjectsSeeded();
  const subjectId = practiceSlugToSubjectId(subject);
  if (!subjectId) return [];

  const ch = await prisma.learnChapter.findFirst({
    where: { subjectId, slug: chapterSlug },
    include: { lessons: { orderBy: { sortOrder: "asc" }, select: { slug: true } } },
  });
  if (!ch) return [];
  return ch.lessons.map((l) => l.slug);
}

export async function getLessonTitleForSlug(
  subject: PracticeSubjectSlug,
  lessonSlug: string,
): Promise<string | null> {
  await ensureSubjectsSeeded();
  const subjectId = practiceSlugToSubjectId(subject);
  if (!subjectId) return null;
  const row = await prisma.learnLesson.findFirst({
    where: { slug: lessonSlug, chapter: { subjectId } },
    select: { title: true },
  });
  return row?.title ?? null;
}

export async function getChapterTitleForSlug(
  subject: PracticeSubjectSlug,
  chapterSlug: string,
): Promise<string | null> {
  await ensureSubjectsSeeded();
  const subjectId = practiceSlugToSubjectId(subject);
  if (!subjectId) return null;
  const row = await prisma.learnChapter.findFirst({
    where: { subjectId, slug: chapterSlug },
    select: { title: true },
  });
  return row?.title ?? null;
}

export async function fetchLearnCurriculumForSubject(
  subject: PracticeSubjectSlug,
): Promise<LearnChapter[]> {
  await ensureSubjectsSeeded();
  const subjectId = practiceSlugToSubjectId(subject);
  if (!subjectId) return [];

  const rows = await prisma.learnChapter.findMany({
    where: { subjectId },
    orderBy: { sortOrder: "asc" },
    include: {
      lessons: { orderBy: { sortOrder: "asc" } },
    },
  });

  const chapters: LearnChapter[] = [];
  for (const c of rows) {
    const lessons: LearnLesson[] = c.lessons.map(
      (l: {
        slug: string;
        title: string;
        headline: string;
        durationMin: number;
        paragraphs: string;
        videoUrl: string | null;
        callouts: string | null;
      }): LearnLesson => ({
        id: l.slug,
        chapterId: c.slug,
        title: l.title,
        durationMin: l.durationMin,
        headline: l.headline,
        paragraphs: parseParagraphs(l.paragraphs),
        videoUrl: l.videoUrl ?? undefined,
        callouts: parseCallouts(l.callouts),
      }),
    );
    chapters.push({
      id: c.slug,
      title: c.title,
      description: c.description,
      lessons,
    });
  }
  return chapters;
}
