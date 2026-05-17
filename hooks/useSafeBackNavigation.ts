"use client";

import { useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { resolvePracticeNavParentHref } from "@/lib/practiceNavSource";

type Options = {
  subject?: PracticeSubjectSlug;
  /** When `from` query is missing or not a known token */
  fallbackParentHref: string;
};

/**
 * Derives a stable parent URL from `?from=` and navigates with push/replace (never `router.back()`).
 */
export function useSafeBackNavigation({ subject, fallbackParentHref }: Options) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get("from");

  const backHref = useMemo(
    () => resolvePracticeNavParentHref(from, subject, fallbackParentHref),
    [from, subject, fallbackParentHref],
  );

  const goBack = useCallback(
    (method: "push" | "replace" = "push") => {
      if (method === "replace") router.replace(backHref);
      else router.push(backHref);
    },
    [router, backHref],
  );

  return { backHref, goBack, rawFrom: from };
}
