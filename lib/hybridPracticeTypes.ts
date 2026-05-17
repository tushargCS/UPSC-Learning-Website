/** JSON meta returned with `/api/questions` for topic-wise / chapter-wise hybrid sessions. */
export type HybridSessionMeta = {
  aiConfigured: boolean;
  aiRequested: boolean;
  /** In-session AI items (ephemeral; not stored in DB). */
  aiCount: number;
  bankSelected: number;
  /** AI was requested but returned nothing usable; session uses bank (or partial bank) only. */
  aiDegraded?: boolean;
  topicId: string | null;
  chapterSlug: string | null;
  difficulty: "easy" | "medium" | "hard" | "mixed";
  /** Human-readable topic or chapter names for this session */
  selections?: string[];
};
