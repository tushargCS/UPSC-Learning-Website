"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { subjectTitle } from "@/lib/practiceTypes";
import { AuthBackButton } from "@/app/components/auth/AuthBackButton";
import { AuthPromptPanel } from "@/app/components/auth/AuthPromptPanel";
import { useSafeBackNavigation } from "@/hooks/useSafeBackNavigation";
import { apiFetch, getClientErrorMessage } from "@/lib/apiClient";
import type {
  PyqDifficultyFilter,
  PyqPracticeMode,
  PyqRunBundleV1,
  PyqSessionRequestBody,
} from "@/lib/pyqSessionTypes";
import { PYQ_RUN_STORAGE_KEY } from "@/lib/pyqRunStorage";

type Props = { subject: PracticeSubjectSlug };

export function PyqSetupClient({ subject }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { status } = useSession();
  const { backHref } = useSafeBackNavigation({
    subject,
    fallbackParentHref: `/practice/${subject}`,
  });

  const returnToSetupUrl = useMemo(() => {
    const qs = searchParams.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [pathname, searchParams]);
  const [metaLoading, setMetaLoading] = useState(true);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [yearsAvail, setYearsAvail] = useState<number[]>([]);
  const [topicsAvail, setTopicsAvail] = useState<string[]>([]);

  const [setupMode, setSetupMode] = useState<PyqPracticeMode>("mixed");
  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [count, setCount] = useState<10 | 20 | 30>(10);
  const [difficulty, setDifficulty] = useState<PyqDifficultyFilter>("mixed");
  const [excludeAttempted, setExcludeAttempted] = useState(true);
  const [showTimer, setShowTimer] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const preTopics = useMemo(() => {
    const raw = searchParams.get("topics");
    if (!raw) return [];
    return raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }, [searchParams]);

  useEffect(() => {
    if (preTopics.length === 0) return;
    setSelectedTopics((prev) => {
      const merged = new Set([...prev, ...preTopics]);
      return [...merged];
    });
  }, [preTopics]);

  const loadMeta = useCallback(async () => {
    setMetaLoading(true);
    setMetaError(null);
    try {
      const data = await apiFetch<{ years?: number[]; topics?: string[] }>(
        `/api/pyq/meta?subject=${encodeURIComponent(subject)}`,
      );
      setYearsAvail(data.years ?? []);
      setTopicsAvail(data.topics ?? []);
    } catch (e) {
      setMetaError(getClientErrorMessage(e, "Network error loading PYQ metadata."));
      setYearsAvail([]);
      setTopicsAvail([]);
    } finally {
      setMetaLoading(false);
    }
  }, [subject]);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  const toggleYear = (y: number) => {
    setSelectedYears((prev) => (prev.includes(y) ? prev.filter((x) => x !== y) : [...prev, y]));
  };

  const toggleTopic = (t: string) => {
    setSelectedTopics((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  const start = async () => {
    if (status !== "authenticated") return;
    setStarting(true);
    setStartError(null);
    const body: PyqSessionRequestBody = {
      subject,
      setupMode,
      years: selectedYears,
      topics: selectedTopics,
      count,
      difficulty,
      excludeAttempted,
      showTimer,
    };
    try {
      const data = await apiFetch<{
        questions?: PyqRunBundleV1["questions"];
        totalCount?: number;
        showTimer?: boolean;
      }>("/api/pyq/session", {
        method: "POST",
        body: JSON.stringify(body),
      });
      const qs = data.questions ?? [];
      if (qs.length === 0) {
        setStartError("No questions returned.");
        return;
      }
      const bundle: PyqRunBundleV1 = {
        v: 1,
        subject,
        showTimer: Boolean(data.showTimer),
        startedAt: Date.now(),
        setupMode,
        years: selectedYears,
        topics: selectedTopics,
        count,
        difficulty,
        questions: qs,
      };
      try {
        sessionStorage.setItem(PYQ_RUN_STORAGE_KEY, JSON.stringify(bundle));
      } catch {
        setStartError("Could not save session in the browser.");
        return;
      }
      router.push(`/practice/${subject}/pyq/run`);
    } catch (e) {
      setStartError(getClientErrorMessage(e, "Could not reach the server. Try again."));
    } finally {
      setStarting(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Checking your session…
      </div>
    );
  }

  if (status !== "authenticated") {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="border-b border-slate-200 bg-white px-4 py-3">
          <AuthBackButton href={`/practice/${subject}`} replace />
        </div>
        <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-4 py-12">
          <AuthPromptPanel
            intent="practice"
            returnTo={returnToSetupUrl}
            onCancel={() => router.push(`/practice/${subject}`)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <AuthBackButton href={backHref} block fallbackHref={`/practice/${subject}`} />

        <header className="mb-8">
          <p className="text-sm font-medium text-primary">PYQ practice</p>
          <h1 className="text-2xl font-semibold text-slate-900">{subjectTitle(subject)}</h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure your set. Questions are drawn from the admin bank and tailored to your filters.
          </p>
        </header>

        {metaError ? (
          <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {metaError}
          </p>
        ) : null}

        <div className="space-y-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
          <section>
            <h2 className="text-sm font-semibold text-slate-900">Mode</h2>
            <p className="mt-1 text-xs text-slate-500">
              Year-wise and topic-wise widen filters when nothing is selected. Mixed uses only what you pick.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(
                [
                  ["year-wise", "Year-wise"],
                  ["topic-wise", "Topic-wise"],
                  ["mixed", "Mixed"],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setSetupMode(val)}
                  className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                    setupMode === val
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-sm font-semibold text-slate-900">Years</h2>
            {metaLoading ? (
              <p className="mt-2 text-sm text-slate-500">Loading years…</p>
            ) : yearsAvail.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No years in bank yet. Add questions in Admin.</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {yearsAvail.map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => toggleYear(y)}
                    className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                      selectedYears.includes(y)
                        ? "border-primary bg-primary/10 font-medium text-primary"
                        : "border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {y}
                  </button>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="text-sm font-semibold text-slate-900">Topics</h2>
            {metaLoading ? (
              <p className="mt-2 text-sm text-slate-500">Loading topics…</p>
            ) : topicsAvail.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No topics in bank yet.</p>
            ) : (
              <div className="mt-3 max-h-48 space-y-2 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                {topicsAvail.map((t) => (
                  <label key={t} className="flex cursor-pointer items-center gap-2 text-sm text-slate-800">
                    <input
                      type="checkbox"
                      checked={selectedTopics.includes(t)}
                      onChange={() => toggleTopic(t)}
                      className="rounded border-slate-300"
                    />
                    <span>{t}</span>
                  </label>
                ))}
              </div>
            )}
          </section>

          <section className="grid gap-6 sm:grid-cols-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Question count</h2>
              <div className="mt-3 flex gap-2">
                {([10, 20, 30] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCount(n)}
                    className={`flex-1 rounded-xl border py-2 text-sm font-medium transition ${
                      count === n
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Difficulty</h2>
              <select
                className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none ring-primary/30 focus:ring-2"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as PyqDifficultyFilter)}
              >
                <option value="mixed">Mixed (balanced)</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </section>

          <section className="flex flex-col gap-3 border-t border-slate-100 pt-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-800">
              <input
                type="checkbox"
                checked={excludeAttempted}
                onChange={(e) => setExcludeAttempted(e.target.checked)}
                className="rounded border-slate-300"
              />
              Prefer unseen questions (exclude ones you already attempted in PYQ)
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-800">
              <input
                type="checkbox"
                checked={showTimer}
                onChange={(e) => setShowTimer(e.target.checked)}
                className="rounded border-slate-300"
              />
              Show elapsed timer during the attempt
            </label>
          </section>

          {startError ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {startError}
            </p>
          ) : null}

          <button
            type="button"
            disabled={starting || metaLoading}
            onClick={() => void start()}
            className="inline-flex w-full cursor-pointer items-center justify-center rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {starting ? "Preparing your PYQ test…" : "Start practice"}
          </button>
        </div>
      </div>
    </div>
  );
}
