"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import type { PracticeModeSlug, PracticeSubjectSlug } from "@/lib/practiceTypes";
import { modeTitle, subjectTitle } from "@/lib/practiceTypes";
import { AuthBackButton } from "@/app/components/auth/AuthBackButton";
import { AuthPromptPanel } from "@/app/components/auth/AuthPromptPanel";
import { apiFetch, getClientErrorMessage } from "@/lib/apiClient";
import type { PracticeRunBundleV1, PracticeScopeRow } from "@/lib/practiceScopeTypes";
import { PRACTICE_RUN_STORAGE_KEY } from "@/lib/practiceRunStorage";
import type { HybridSessionMeta } from "@/lib/hybridPracticeTypes";
import type { PracticeQuestion } from "@/lib/practiceTypes";

type Props = {
  subject: PracticeSubjectSlug;
  mode: Extract<PracticeModeSlug, "topic-wise" | "chapter-wise">;
};

const copy = {
  "topic-wise": {
    title: "Topic-wise Practice",
    scopeType: "topics",
    apiMode: "topic",
    empty: "No topics yet. Ask an admin to add topics for this subject.",
    hint: "Select one or more topics. Questions will be generated only from your selection.",
  },
  "chapter-wise": {
    title: "Chapter-wise Practice",
    scopeType: "chapters",
    apiMode: "chapter",
    empty: "No chapters yet. Ask an admin to add chapters for this subject.",
    hint: "Select one or more chapters. Questions will be generated only from your selection.",
  },
} as const;

export function PracticeScopeSetupClient({ subject, mode }: Props) {
  const router = useRouter();
  const { status } = useSession();
  const cfg = copy[mode];

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [scopes, setScopes] = useState<PracticeScopeRow[]>([]);
  const [selected, setSelected] = useState<PracticeScopeRow[]>([]);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const loadScopes = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await apiFetch<{
        topics?: PracticeScopeRow[];
        chapters?: PracticeScopeRow[];
      }>(`/api/practice/scopes?subject=${encodeURIComponent(subject)}&type=${cfg.scopeType}`);
      const list =
        cfg.scopeType === "topics" ? (data.topics ?? []) : (data.chapters ?? []);
      setScopes(list);
    } catch (e) {
      setLoadError(getClientErrorMessage(e, "Network error."));
      setScopes([]);
    } finally {
      setLoading(false);
    }
  }, [subject, cfg.scopeType]);

  useEffect(() => {
    void loadScopes();
  }, [loadScopes]);

  const toggle = (row: PracticeScopeRow) => {
    setSelected((prev) => {
      const has = prev.some((x) => x.id === row.id);
      if (has) return prev.filter((x) => x.id !== row.id);
      return [...prev, row];
    });
  };

  const start = async () => {
    if (status !== "authenticated" || selected.length === 0) return;
    setStarting(true);
    setStartError(null);
    const selections = selected.map((s) => s.name);
    try {
      const data = await apiFetch<{
        questions?: PracticeQuestion[];
        hybrid?: HybridSessionMeta;
        selectionIds?: number[];
        selections?: string[];
      }>("/api/practice/session", {
        method: "POST",
        body: JSON.stringify({
          subject,
          mode: cfg.apiMode,
          selections,
        }),
        timeoutMs: 120_000,
      });
      const qs = data.questions ?? [];
      if (qs.length === 0) {
        setStartError("No questions returned.");
        return;
      }
      const bundle: PracticeRunBundleV1 = {
        v: 1,
        subject,
        mode,
        selections: data.selections ?? selections,
        selectionIds: data.selectionIds ?? selected.map((s) => s.id),
        questions: qs,
        hybrid: data.hybrid,
      };
      try {
        sessionStorage.setItem(PRACTICE_RUN_STORAGE_KEY, JSON.stringify(bundle));
      } catch {
        setStartError("Could not save session in the browser.");
        return;
      }
      router.push(`/practice/${subject}/${mode}/run`);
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
            returnTo={`/practice/${subject}/${mode}`}
            onCancel={() => router.push(`/practice/${subject}`)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-lg">
        <AuthBackButton href={`/practice/${subject}`} block fallbackHref="/practice" />

        <p className="text-sm font-medium text-primary">Practice · {subjectTitle(subject)}</p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900">{cfg.title}</h1>
        <p className="mt-2 text-sm text-slate-600">{cfg.hint}</p>

        {loadError ? (
          <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {loadError}
          </p>
        ) : null}

        {starting ? (
          <div className="mt-8 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-8 text-center">
            <p className="text-sm font-semibold text-indigo-900">Generating questions…</p>
            <p className="mt-2 text-xs text-indigo-800/90">
              Building your session from the selected {cfg.scopeType} only. This may take a moment.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-6 flex items-center justify-between text-sm">
              <span className="font-medium text-slate-700">
                {selected.length} selected
              </span>
              {selected.length > 0 ? (
                <button
                  type="button"
                  className="text-indigo-700 hover:underline"
                  onClick={() => setSelected([])}
                >
                  Clear
                </button>
              ) : null}
            </div>

            <div className="mt-3 max-h-[min(24rem,50vh)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
              {loading ? (
                <p className="px-3 py-6 text-center text-sm text-slate-500">Loading…</p>
              ) : scopes.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-slate-500">{cfg.empty}</p>
              ) : (
                <ul className="space-y-1">
                  {scopes.map((row) => {
                    const on = selected.some((s) => s.id === row.id);
                    return (
                      <li key={row.id}>
                        <button
                          type="button"
                          onClick={() => toggle(row)}
                          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition ${
                            on
                              ? "bg-indigo-50 font-medium text-indigo-950 ring-1 ring-indigo-200"
                              : "text-slate-800 hover:bg-slate-50"
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-xs ${
                              on
                                ? "border-indigo-600 bg-indigo-600 text-white"
                                : "border-slate-300 bg-white"
                            }`}
                            aria-hidden
                          >
                            {on ? "✓" : ""}
                          </span>
                          {row.name}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {startError ? (
              <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {startError}
              </p>
            ) : null}

            <button
              type="button"
              disabled={selected.length === 0 || starting}
              onClick={() => void start()}
              className="mt-6 w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              Start Practice
            </button>
          </>
        )}
      </div>
    </div>
  );
}
