/**
 * URL / route subject keys for Polity, History, and Economy.
 *
 * The earlier `"math" | "english" | "hindi"` union was never used in this codebase; it was stale.
 * Canonical slug list lives in `@/lib/practiceTypes` (`PracticeSubjectSlug`); this file re-exports it as `SubjectId` for a stable name in `models/`.
 */
export type { PracticeSubjectSlug as SubjectId } from "@/lib/practiceTypes";
