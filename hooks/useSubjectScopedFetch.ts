"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { getClientErrorMessage } from "@/lib/apiClient";

/**
 * Loads data for the active subject. Clears stale results immediately on subject change
 * and ignores out-of-order responses from earlier requests.
 */
export function useSubjectScopedFetch<T>(
  subject: PracticeSubjectSlug,
  empty: T,
  fetcher: (subject: PracticeSubjectSlug, signal: AbortSignal) => Promise<T>,
  /** Additional values that should trigger a refetch (e.g. practice mode). */
  extraDeps: readonly unknown[] = [],
): {
  data: T;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  clearError: () => void;
} {
  const [data, setData] = useState<T>(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const generationRef = useRef(0);
  const reloadAbortRef = useRef<AbortController | null>(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const runFetch = useCallback(
    async (activeSubject: PracticeSubjectSlug, signal: AbortSignal, gen: number) => {
      setLoading(true);
      setError(null);
      setData(empty);
      try {
        const result = await fetcherRef.current(activeSubject, signal);
        if (gen !== generationRef.current) return;
        setData(result);
      } catch (e) {
        if (gen !== generationRef.current) return;
        if (e instanceof DOMException && e.name === "AbortError") return;
        setError(getClientErrorMessage(e, "Network error."));
        setData(empty);
      } finally {
        if (gen === generationRef.current) {
          setLoading(false);
        }
      }
    },
    [empty],
  );

  useEffect(() => {
    reloadAbortRef.current?.abort();
    const gen = ++generationRef.current;
    const controller = new AbortController();
    reloadAbortRef.current = controller;
    void runFetch(subject, controller.signal, gen);
    return () => {
      controller.abort();
      if (reloadAbortRef.current === controller) {
        reloadAbortRef.current = null;
      }
    };
  }, [subject, runFetch, ...extraDeps]);

  const reload = useCallback(async () => {
    reloadAbortRef.current?.abort();
    const gen = ++generationRef.current;
    const controller = new AbortController();
    reloadAbortRef.current = controller;
    await runFetch(subject, controller.signal, gen);
  }, [subject, runFetch]);

  const clearError = useCallback(() => setError(null), []);

  return { data, loading, error, reload, clearError };
}
