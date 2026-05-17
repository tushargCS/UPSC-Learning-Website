import { prisma } from "@/db/prisma";
import { slugifyTitle } from "@/lib/learnAdminValidation";

/** `titleOrSuggestedSlug` is slugified; use chapter title or an explicit slug string. */
export async function uniqueChapterSlug(subjectId: number, titleOrSuggestedSlug: string): Promise<string> {
  const base = slugifyTitle(titleOrSuggestedSlug);
  let slug = base;
  let n = 0;
  for (;;) {
    const hit = await prisma.learnChapter.findFirst({ where: { subjectId, slug } });
    if (!hit) return slug;
    n += 1;
    slug = `${base}-${n}`;
  }
}

export async function uniqueLessonSlug(chapterId: number, titleOrSuggestedSlug: string): Promise<string> {
  const base = slugifyTitle(titleOrSuggestedSlug);
  let slug = base;
  let n = 0;
  for (;;) {
    const hit = await prisma.learnLesson.findFirst({ where: { chapterId, slug } });
    if (!hit) return slug;
    n += 1;
    slug = `${base}-${n}`;
  }
}
