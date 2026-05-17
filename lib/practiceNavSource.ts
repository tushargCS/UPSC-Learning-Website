import type { PracticeSubjectSlug } from "@/lib/practiceTypes";

/**
 * Query param `from=` for predictable “Back” targets (never rely on browser history).
 * Use with `useSafeBackNavigation` on nested practice screens.
 */
export const PRACTICE_NAV_FROM = {
  DASHBOARD: "dashboard",
  PRACTICE_HOME: "practice_home",
  SUBJECT_MODES: "subject_modes",
  PYQ_RUN: "pyq_run",
} as const;

export type PracticeNavFrom = (typeof PRACTICE_NAV_FROM)[keyof typeof PRACTICE_NAV_FROM];

const ALL: readonly string[] = Object.values(PRACTICE_NAV_FROM);

export function isPracticeNavFrom(s: string | null | undefined): s is PracticeNavFrom {
  return s != null && ALL.includes(s);
}

/**
 * Parent URL for a given `from` value and optional subject context.
 */
export function resolvePracticeNavParentHref(
  from: string | null | undefined,
  subject: PracticeSubjectSlug | undefined,
  /** When `from` is missing or unknown */
  fallbackHref: string,
): string {
  if (!isPracticeNavFrom(from)) return fallbackHref;
  switch (from) {
    case PRACTICE_NAV_FROM.DASHBOARD:
      return "/";
    case PRACTICE_NAV_FROM.PRACTICE_HOME:
      return "/practice";
    case PRACTICE_NAV_FROM.SUBJECT_MODES:
    case PRACTICE_NAV_FROM.PYQ_RUN:
      return subject ? `/practice/${subject}` : "/practice";
    default:
      return fallbackHref;
  }
}

/**
 * PYQ setup URL with stable `from` (defaults to subject mode hub).
 */
export function buildPyqSetupHref(
  subject: PracticeSubjectSlug,
  opts?: { topics?: string; from?: PracticeNavFrom },
): string {
  const params = new URLSearchParams();
  params.set("from", opts?.from ?? PRACTICE_NAV_FROM.SUBJECT_MODES);
  if (opts?.topics) params.set("topics", opts.topics);
  return `/practice/${subject}/pyq/setup?${params.toString()}`;
}
