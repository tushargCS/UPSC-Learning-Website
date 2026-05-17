export type PyqDifficulty = "easy" | "medium" | "hard";

export const PYQ_OPTION_LETTERS = ["A", "B", "C", "D"] as const;
export type PyqOptionLetter = (typeof PYQ_OPTION_LETTERS)[number];

export function letterToOptionIndex(letter: string): number | null {
  const u = letter.trim().toUpperCase();
  const i = PYQ_OPTION_LETTERS.indexOf(u as PyqOptionLetter);
  return i >= 0 ? i : null;
}

export function indexToLetter(index: number): PyqOptionLetter | null {
  if (index < 0 || index > 3) return null;
  return PYQ_OPTION_LETTERS[index];
}

export function parseOptionsJson(raw: string): [string, string, string, string] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length !== 4) return null;
  const opts = parsed.map((x) => String(x).trim());
  if (opts.some((s) => s.length === 0)) return null;
  return opts as [string, string, string, string];
}

export function isPyqDifficulty(s: string): s is PyqDifficulty {
  return s === "easy" || s === "medium" || s === "hard";
}
