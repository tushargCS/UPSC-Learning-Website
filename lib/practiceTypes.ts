export type PracticeSubjectSlug = "polity" | "history" | "economy";

export type PracticeModeSlug = "topic-wise" | "pyq" | "chapter-wise";

export type PracticeQuestion = {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  /** Present when sourced from bank or persisted AI row */
  explanation?: string | null;
  /** bank = seeded/filtered bank; ai = generated then persisted under practice:ai-hybrid */
  source?: "bank" | "ai";
};

export const PRACTICE_SUBJECTS: PracticeSubjectSlug[] = [
  "polity",
  "history",
  "economy",
];

export const PRACTICE_MODES: PracticeModeSlug[] = [
  "topic-wise",
  "pyq",
  "chapter-wise",
];

export function isPracticeSubjectSlug(s: string): s is PracticeSubjectSlug {
  return (PRACTICE_SUBJECTS as readonly string[]).includes(s);
}

export function isPracticeModeSlug(s: string): s is PracticeModeSlug {
  return (PRACTICE_MODES as readonly string[]).includes(s);
}

export function subjectTitle(slug: PracticeSubjectSlug): string {
  return slug.charAt(0).toUpperCase() + slug.slice(1);
}

/** Uppercase label for admin confirmations (e.g. "ECONOMY"). */
export function subjectBannerLabel(slug: PracticeSubjectSlug): string {
  return slug.toUpperCase();
}

export function modeTitle(slug: PracticeModeSlug): string {
  if (slug === "pyq") return "PYQ";
  if (slug === "topic-wise") return "Topic-wise";
  return "Chapter-wise";
}
