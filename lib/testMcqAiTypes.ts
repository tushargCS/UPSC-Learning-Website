export type AiTestGenerationInput = {
  subjectTitle: string;
  count: number;
  /** When false, AI returns questions only (explanations generated after submit). */
  includeExplanations: boolean;
};

export type TestExplanationInput = {
  questionId: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  selectedIndex: number | null;
};
