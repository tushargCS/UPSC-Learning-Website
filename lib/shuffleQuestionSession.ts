import type { PracticeQuestion } from "./practiceTypes";
import { shuffleOptions } from "./shuffleMcq";

/** Per-session shuffle of the four options while keeping the same underlying bank row `id`. */
export function shuffleQuestionOptionsForSession(
  qs: PracticeQuestion[],
  sessionKey: string,
): PracticeQuestion[] {
  return qs.map((q, i) => {
    const correct = q.options[q.correctIndex];
    const wrong = q.options.filter((_, idx) => idx !== q.correctIndex) as [
      string,
      string,
      string,
    ];
    const seed =
      sessionKey.length * 991 +
      i * 127 +
      q.id.charCodeAt(0) * 17 +
      (q.id.length > 1 ? q.id.charCodeAt(1) : 0);
    const { options, correctIndex } = shuffleOptions(correct, wrong, seed);
    return { ...q, options, correctIndex };
  });
}
