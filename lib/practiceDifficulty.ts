export type PracticeDifficultyParam = "easy" | "medium" | "hard" | "mixed";

export function parsePracticeDifficultyParam(
  raw: string | null,
): PracticeDifficultyParam {
  if (raw === "easy" || raw === "medium" || raw === "hard" || raw === "mixed") {
    return raw;
  }
  return "mixed";
}

/**
 * Future: weight by recent UserPerformance / topic accuracy.
 * For now returns the requested param or a balanced default.
 */
export function resolveDifficultyForHybrid(_userId: string | undefined): PracticeDifficultyParam {
  void _userId;
  return "mixed";
}
