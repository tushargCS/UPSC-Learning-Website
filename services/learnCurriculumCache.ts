import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { fetchLearnCurriculumForSubject } from "@/services/learnService";

/** Cross-request cache for learn curriculum (admin updates visible within ~60s). */
export const getCachedLearnCurriculum = cache(async (subject: PracticeSubjectSlug) => {
  return unstable_cache(
    () => fetchLearnCurriculumForSubject(subject),
    ["learn-curriculum-v1", subject],
    { revalidate: 60, tags: [`learn-curriculum-${subject}`] },
  )();
});
