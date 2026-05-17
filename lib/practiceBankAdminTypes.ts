/** Admin + API filter: only topic-wise and chapter-wise bank (never PYQ `Question`). */
export type PracticeBankAdminMode = "topic-wise" | "chapter-wise";

export function isPracticeBankAdminMode(s: string): s is PracticeBankAdminMode {
  return s === "topic-wise" || s === "chapter-wise";
}
