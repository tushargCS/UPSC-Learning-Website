import type { SelectorSubject } from "@/models/selectorSubject";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";

const MAP: Record<PracticeSubjectSlug, SelectorSubject> = {
  polity: "Polity",
  history: "History",
  economy: "Economy",
};

export function practiceSubjectToSelector(
  slug: PracticeSubjectSlug,
): SelectorSubject {
  return MAP[slug];
}
