import { subjectBannerLabel, type PracticeSubjectSlug } from "@/lib/practiceTypes";

/** e.g. "Lesson added to ECONOMY" */
export function adminSubjectSuccessMessage(
  action: string,
  subject: PracticeSubjectSlug,
  detail?: string,
): string {
  const label = subjectBannerLabel(subject);
  if (detail) {
    return `${action} to ${label} → ${detail}`;
  }
  return `${action} to ${label}`;
}
