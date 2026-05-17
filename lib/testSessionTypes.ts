import type { PracticeQuestion } from "@/lib/practiceTypes";

export type StoredTestQuestion = PracticeQuestion & {
  sessionOrder: number;
};

export type TestSessionResponse = {
  sessionId: string;
  questions: PracticeQuestion[];
  loadedCount: number;
  total: number;
  status: "loading" | "ready";
};

export type TestSubmitReviewItem = {
  questionId: string;
  prompt: string;
  options: PracticeQuestion["options"];
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string | null;
  markedForReview: boolean;
};

export type TestSubmitResult = {
  correct: number;
  incorrect: number;
  attempted: number;
  unattempted: number;
  total: number;
  accuracyPct: number;
  timeTakenSeconds: number;
  items: TestSubmitReviewItem[];
};
