import "server-only";
import { badRequest, notFound } from "@/lib/errors";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import { practiceSlugToUpsSubject } from "@/lib/pyqSubject";
import type { PracticeBankAdminMode } from "@/lib/practiceBankAdminTypes";
import { bankContextForPractice } from "@/lib/questionContext";
import { prisma } from "@/db/prisma";
import { ensureSubjectsSeeded, practiceSlugToSubjectId } from "@/services/subjectSeed";

export async function requireSubjectIdFromSlug(
  slug: string,
): Promise<{ subject: PracticeSubjectSlug; subjectId: number }> {
  if (!isPracticeSubjectSlug(slug)) {
    throw badRequest("subject must be one of: polity, history, economy");
  }
  await ensureSubjectsSeeded();
  const subjectId = practiceSlugToSubjectId(slug);
  if (!subjectId) {
    throw badRequest("Could not resolve subject");
  }
  return { subject: slug, subjectId };
}

/** Ensures a learn chapter exists and belongs to the given subject slug. */
export async function assertLearnChapterBelongsToSubject(
  chapterId: number,
  subjectSlug: PracticeSubjectSlug,
) {
  const { subjectId, subject } = await requireSubjectIdFromSlug(subjectSlug);
  const chapter = await prisma.learnChapter.findUnique({ where: { id: chapterId } });
  if (!chapter) {
    throw badRequest("chapterId does not match any chapter");
  }
  if (chapter.subjectId !== subjectId) {
    throw badRequest(
      `Chapter #${chapterId} does not belong to ${subject}. Choose a chapter listed for the selected subject.`,
    );
  }
  return chapter;
}

/** Ensures a learn lesson exists and its chapter belongs to the given subject slug. */
export async function assertLearnLessonBelongsToSubject(
  lessonId: number,
  subjectSlug: PracticeSubjectSlug,
) {
  const { subjectId, subject } = await requireSubjectIdFromSlug(subjectSlug);
  const lesson = await prisma.learnLesson.findUnique({
    where: { id: lessonId },
    include: { chapter: { select: { subjectId: true } } },
  });
  if (!lesson) {
    throw badRequest("Lesson not found");
  }
  if (lesson.chapter.subjectId !== subjectId) {
    throw badRequest(`Lesson #${lessonId} does not belong to ${subject}.`);
  }
  return lesson;
}

/** Ensures a practice topic exists and belongs to the given subject slug. */
export async function assertPracticeTopicBelongsToSubject(
  topicId: number,
  subjectSlug: PracticeSubjectSlug,
) {
  const { subjectId, subject } = await requireSubjectIdFromSlug(subjectSlug);
  const row = await prisma.practiceTopic.findUnique({ where: { id: topicId } });
  if (!row) {
    throw notFound("Topic not found");
  }
  if (row.subjectId !== subjectId) {
    throw badRequest(
      `Topic #${topicId} does not belong to ${subject}. Switch subject or pick a topic from the active list.`,
    );
  }
  return row;
}

/** Ensures a practice chapter (scope entity) belongs to the given subject slug. */
export async function assertPracticeChapterBelongsToSubject(
  chapterId: number,
  subjectSlug: PracticeSubjectSlug,
) {
  const { subjectId, subject } = await requireSubjectIdFromSlug(subjectSlug);
  const row = await prisma.practiceChapter.findUnique({ where: { id: chapterId } });
  if (!row) {
    throw notFound("Chapter not found");
  }
  if (row.subjectId !== subjectId) {
    throw badRequest(
      `Practice chapter #${chapterId} does not belong to ${subject}. Switch subject or pick a chapter from the active list.`,
    );
  }
  return row;
}

/** Ensures a bank question belongs to the given subject (and optional practice mode). */
export async function assertBankQuestionBelongsToSubject(
  questionId: number,
  subjectSlug: PracticeSubjectSlug,
  mode?: PracticeBankAdminMode,
) {
  const { subjectId, subject } = await requireSubjectIdFromSlug(subjectSlug);
  const row = await prisma.bankQuestion.findUnique({ where: { id: questionId } });
  if (!row) {
    throw notFound("Question not found");
  }
  if (row.subjectId !== subjectId) {
    throw badRequest(`Question #${questionId} does not belong to ${subject}.`);
  }
  if (mode !== undefined) {
    const expectedContext = bankContextForPractice(mode);
    if (row.context !== expectedContext) {
      throw badRequest(
        `Question #${questionId} is not in the ${mode} bank for ${subject}.`,
      );
    }
  }
  return row;
}

/** Ensures a PYQ row belongs to the given subject slug. */
export async function assertPyqQuestionBelongsToSubject(
  questionId: string,
  subjectSlug: PracticeSubjectSlug,
) {
  const ups = practiceSlugToUpsSubject(subjectSlug);
  const row = await prisma.question.findUnique({ where: { id: questionId } });
  if (!row) {
    throw notFound("Question not found");
  }
  if (row.subject !== ups) {
    throw badRequest(
      `PYQ does not belong to ${subjectSlug}. It is stored under ${row.subject}.`,
    );
  }
  return row;
}

/** Validates topicId string references a practice topic for the subject (topic-wise bank). */
export async function assertBankTopicIdForSubject(
  topicIdRaw: string,
  subjectSlug: PracticeSubjectSlug,
) {
  const trimmed = topicIdRaw.trim();
  if (!trimmed) return;
  const id = Number.parseInt(trimmed, 10);
  if (!Number.isInteger(id) || id < 1) {
    throw badRequest("topicId must be the numeric id from Manage Topics for the selected subject");
  }
  await assertPracticeTopicBelongsToSubject(id, subjectSlug);
}

/** Validates chapterSlug string references a practice chapter for the subject (chapter-wise bank). */
export async function assertBankChapterIdForSubject(
  chapterIdRaw: string,
  subjectSlug: PracticeSubjectSlug,
) {
  const trimmed = chapterIdRaw.trim();
  if (!trimmed) return;
  const id = Number.parseInt(trimmed, 10);
  if (!Number.isInteger(id) || id < 1) {
    throw badRequest(
      "chapterSlug must be the numeric id from Manage Chapters for the selected subject",
    );
  }
  await assertPracticeChapterBelongsToSubject(id, subjectSlug);
}
