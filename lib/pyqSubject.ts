import type { PracticeSubjectSlug } from "@/lib/practiceTypes";

export type UpsSubjectLabel = "Polity" | "History" | "Economy";

const SLUG_TO_UPS: Record<PracticeSubjectSlug, UpsSubjectLabel> = {
  polity: "Polity",
  history: "History",
  economy: "Economy",
};

export function practiceSlugToUpsSubject(slug: PracticeSubjectSlug): UpsSubjectLabel {
  return SLUG_TO_UPS[slug];
}

export function upsSubjectToPracticeSlug(subject: string): PracticeSubjectSlug {
  const entry = Object.entries(SLUG_TO_UPS).find(([, v]) => v === subject);
  if (!entry) return "polity";
  return entry[0] as PracticeSubjectSlug;
}

export function isUpsSubjectLabel(s: string): s is UpsSubjectLabel {
  return s === "Polity" || s === "History" || s === "Economy";
}
