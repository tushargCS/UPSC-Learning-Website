import type { PracticeSubjectSlug } from "@/lib/practiceTypes";

/** Fixed Subject.id values — must match `services/subjectSeed.ts` and `prisma/seed.ts`. */
export const PRACTICE_SUBJECT_ID: Record<PracticeSubjectSlug, number> = {
  polity: 1,
  history: 2,
  economy: 3,
};

export function isChapterForSubject(
  chapter: { subjectId: number },
  subject: PracticeSubjectSlug,
): boolean {
  return chapter.subjectId === PRACTICE_SUBJECT_ID[subject];
}
