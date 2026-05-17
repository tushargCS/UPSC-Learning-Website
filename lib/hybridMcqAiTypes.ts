import type { PracticeDifficultyParam } from "@/lib/practiceDifficulty";

export type AiHybridGenerationInput = {
  subjectTitle: string;
  mode: "topic-wise" | "chapter-wise";
  /** Admin topic/chapter names — AI must stay within these only */
  strictScopeLabels: string[];
  count: number;
  difficulty: PracticeDifficultyParam;
};
