export type LessonCalloutVariant = "exam_tip" | "important" | "example";

export type LessonCallout = {
  variant: LessonCalloutVariant;
  title: string;
  body: string;
};

export type LearnLesson = {
  id: string;
  chapterId: string;
  title: string;
  durationMin: number;
  /** Short preview under title (Udemy-style) */
  headline: string;
  /** Rich-ish plain paragraphs; wrap phrases in **double asterisks** for emphasis */
  paragraphs: string[];
  /** YouTube watch or embed URL */
  videoUrl?: string | null;
  callouts?: LessonCallout[];
};

export type LearnChapter = {
  id: string;
  title: string;
  description: string;
  lessons: LearnLesson[];
};

export function flattenLessonsIn(chapters: LearnChapter[]): LearnLesson[] {
  return chapters.flatMap((c) => c.lessons);
}

export function findLessonInChapters(
  chapters: LearnChapter[],
  lessonId: string | null,
): { lesson: LearnLesson; chapter: LearnChapter } | null {
  if (!lessonId) return null;
  for (const chapter of chapters) {
    const lesson = chapter.lessons.find((l) => l.id === lessonId);
    if (lesson) return { lesson, chapter };
  }
  return null;
}

export function firstLessonInChapters(
  chapters: LearnChapter[],
): { lesson: LearnLesson; chapter: LearnChapter } | null {
  const first = chapters[0]?.lessons[0];
  const ch0 = chapters[0];
  if (!first || !ch0) return null;
  return { lesson: first, chapter: ch0 };
}

export function nextLessonAfter(
  chapters: LearnChapter[],
  currentLessonId: string,
): LearnLesson | null {
  const flat = flattenLessonsIn(chapters);
  const idx = flat.findIndex((l) => l.id === currentLessonId);
  if (idx < 0 || idx >= flat.length - 1) return null;
  return flat[idx + 1] ?? null;
}
