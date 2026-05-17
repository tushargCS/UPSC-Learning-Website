import type { PracticeModeSlug, PracticeSubjectSlug } from "@/lib/practiceTypes";

export type PracticeScopeRow = {
  id: number;
  name: string;
  sortOrder: number;
};

/** POST /api/practice/session body */
export type PracticeSessionRequestBody = {
  subject?: string;
  /** `topic` | `chapter` (also accepts topic-wise / chapter-wise) */
  mode?: string;
  /** Display names from admin-managed topics/chapters */
  selections?: string[];
};

export type PracticeRunBundleV1 = {
  v: 1;
  subject: PracticeSubjectSlug;
  mode: PracticeModeSlug;
  selections: string[];
  selectionIds: number[];
  questions: import("@/lib/practiceTypes").PracticeQuestion[];
  hybrid?: import("@/lib/hybridPracticeTypes").HybridSessionMeta;
};
