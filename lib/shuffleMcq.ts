import type { PracticeQuestion } from "@/lib/practiceTypes";

export function shuffleOptions(
  correct: string,
  wrong: [string, string, string],
  seed: number,
): { options: PracticeQuestion["options"]; correctIndex: 0 | 1 | 2 | 3 } {
  const entries = [
    { text: correct, isCorrect: true },
    { text: wrong[0], isCorrect: false },
    { text: wrong[1], isCorrect: false },
    { text: wrong[2], isCorrect: false },
  ];
  for (let i = entries.length - 1; i > 0; i--) {
    const j = Math.abs((seed * 31 + i * 17) % (i + 1));
    const t = entries[i];
    entries[i] = entries[j]!;
    entries[j] = t!;
  }
  const correctIndex = entries.findIndex((e) => e.isCorrect) as 0 | 1 | 2 | 3;
  return {
    options: entries.map((e) => e.text) as PracticeQuestion["options"],
    correctIndex,
  };
}
