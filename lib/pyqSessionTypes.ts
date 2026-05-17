import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import type { PyqDifficulty } from "@/lib/pyqMcq";

export type PyqPracticeMode = "year-wise" | "topic-wise" | "mixed";

export type PyqDifficultyFilter = "mixed" | PyqDifficulty;

export type PyqSessionQuestionPublic = {
  id: string;
  questionText: string;
  options: [string, string, string, string];
  topic: string;
  year: number;
  difficulty: PyqDifficulty;
};

export type PyqSessionRequestBody = {
  subject: PracticeSubjectSlug;
  setupMode?: PyqPracticeMode;
  years?: number[];
  topics?: string[];
  count?: 10 | 20 | 30;
  difficulty?: PyqDifficultyFilter;
  excludeAttempted?: boolean;
  showTimer?: boolean;
  /** When set, skips the smart engine and returns this fixed set (e.g. reattempt wrong). */
  reattemptQuestionIds?: string[];
};

export type PyqRunBundleV1 = {
  v: 1;
  subject: PracticeSubjectSlug;
  showTimer: boolean;
  startedAt: number;
  setupMode: PyqPracticeMode;
  years: number[];
  topics: string[];
  count: number;
  difficulty: PyqDifficultyFilter;
  questions: PyqSessionQuestionPublic[];
};
