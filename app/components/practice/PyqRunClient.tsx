"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { subjectTitle } from "@/lib/practiceTypes";
import { buildPyqSetupHref, PRACTICE_NAV_FROM } from "@/lib/practiceNavSource";
import { apiFetch, getClientErrorMessage } from "@/lib/apiClient";
import type { PyqRunBundleV1 } from "@/lib/pyqSessionTypes";
import { PYQ_RUN_STORAGE_KEY } from "@/lib/pyqRunStorage";
import { LeavePracticeModal } from "@/app/components/practice/LeavePracticeModal";
import { PyqSessionBar } from "@/app/components/practice/PyqSessionBar";
import { PyqSidebarGrid } from "@/app/components/practice/PyqSidebarGrid";
import { AuthBackButton } from "@/app/components/auth/AuthBackButton";
import { AuthPromptPanel } from "@/app/components/auth/AuthPromptPanel";
import { PyqResultPanel, type PyqSubmitResponse } from "@/app/components/practice/PyqResultPanel";

type Props = { subject: PracticeSubjectSlug };

type Phase = "boot" | "active" | "submitting" | "result";

export function PyqRunClient({ subject }: Props) {
  const router = useRouter();
  const { status } = useSession();
  const pyqSetupFromRunHref = buildPyqSetupHref(subject, { from: PRACTICE_NAV_FROM.PYQ_RUN });
  const subjectHubAfterExitHref = `/practice/${subject}?from=${PRACTICE_NAV_FROM.PRACTICE_HOME}`;
  const [phase, setPhase] = useState<Phase>("boot");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [bundle, setBundle] = useState<PyqRunBundleV1 | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [marked, setMarked] = useState<boolean[]>([]);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [result, setResult] = useState<PyqSubmitResponse | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const startedAtRef = useRef<number>(0);

  const readBundle = useCallback((): PyqRunBundleV1 | null => {
    if (typeof window === "undefined") return null;
    try {
      const raw = sessionStorage.getItem(PYQ_RUN_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as PyqRunBundleV1;
      if (parsed?.v !== 1 || parsed.subject !== subject || !Array.isArray(parsed.questions)) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }, [subject]);

  const hydrate = useCallback(() => {
    setLoadError(null);
    const b = readBundle();
    if (!b || b.questions.length === 0) {
      setLoadError("No active PYQ session.");
      setBundle(null);
      setPhase("boot");
      return;
    }
    setBundle(b);
    setAnswers(Array(b.questions.length).fill(null));
    setMarked(Array(b.questions.length).fill(false));
    setCurrentIndex(0);
    setResult(null);
    setSubmitError(null);
    setElapsed(0);
    startedAtRef.current = Date.now();
    setPhase("active");
  }, [readBundle]);

  useEffect(() => {
    if (status !== "authenticated") return;
    hydrate();
  }, [status, hydrate]);

  useEffect(() => {
    if (phase !== "active" || !bundle?.showTimer) return;
    const id = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, bundle?.showTimer]);

  useEffect(() => {
    if (phase !== "active") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const n = bundle?.questions.length ?? 0;
      if (n === 0) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setCurrentIndex((i) => Math.min(n - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        setMarked((prev) => {
          const next = [...prev];
          const i = currentIndex;
          next[i] = !next[i];
          return next;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, bundle?.questions.length, currentIndex]);

  useEffect(() => {
    if (phase !== "active") return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [phase]);

  const questionCount = bundle?.questions.length ?? 0;

  const submit = async () => {
    if (!bundle || questionCount === 0) return;
    setSubmitError(null);
    setPhase("submitting");
    const secondsElapsed = Math.floor((Date.now() - startedAtRef.current) / 1000);
    const answersPayload = bundle.questions.map((q, i) => ({
      questionId: q.id,
      selectedIndex: answers[i],
    }));
    try {
      const data = await apiFetch<PyqSubmitResponse>("/api/pyq/submit", {
        method: "POST",
        body: JSON.stringify({ subject, secondsElapsed, answers: answersPayload }),
      });
      setResult(data);
      try {
        sessionStorage.removeItem(PYQ_RUN_STORAGE_KEY);
      } catch {
        /* ignore */
      }
      setPhase("result");
    } catch (e) {
      setSubmitError(getClientErrorMessage(e, "Could not submit. Check your connection."));
      setPhase("active");
    }
  };

  const reattemptWrong = async () => {
    if (!result || result.wrongQuestionIds.length === 0) return;
    setSubmitError(null);
    setPhase("submitting");
    try {
      const data = await apiFetch<{
        questions?: PyqRunBundleV1["questions"];
        showTimer?: boolean;
      }>("/api/pyq/session", {
        method: "POST",
        body: JSON.stringify({
          subject,
          reattemptQuestionIds: result.wrongQuestionIds,
          showTimer: bundle?.showTimer ?? false,
        }),
      });
      if (!data.questions?.length) {
        setSubmitError("Could not load reattempt set.");
        setPhase("result");
        return;
      }
      const nb: PyqRunBundleV1 = {
        v: 1,
        subject,
        showTimer: Boolean(data.showTimer),
        startedAt: Date.now(),
        setupMode: "mixed",
        years: [],
        topics: [],
        count: data.questions.length,
        difficulty: "mixed",
        questions: data.questions,
      };
      sessionStorage.setItem(PYQ_RUN_STORAGE_KEY, JSON.stringify(nb));
      hydrate();
    } catch (e) {
      setSubmitError(getClientErrorMessage(e, "Network error starting reattempt."));
      setPhase("result");
    }
  };

  const pickOption = (opt: number) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[currentIndex] = opt;
      return next;
    });
  };

  const q = useMemo(() => {
    if (!bundle || questionCount === 0) return null;
    return bundle.questions[currentIndex] ?? null;
  }, [bundle, questionCount, currentIndex]);

  if (status === "loading" || (status === "authenticated" && phase === "boot" && !loadError)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Preparing your PYQ test…
      </div>
    );
  }

  if (status !== "authenticated") {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="border-b border-slate-200 bg-white px-4 py-3">
          <AuthBackButton href={subjectHubAfterExitHref} replace />
        </div>
        <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-4 py-12">
          <AuthPromptPanel
            intent="practice"
            returnTo={`/practice/${subject}/pyq/run`}
            onCancel={() => router.replace(subjectHubAfterExitHref)}
          />
        </div>
      </div>
    );
  }

  if (loadError || !bundle || questionCount === 0) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="border-b border-slate-200 bg-white px-4 py-3">
          <div className="mx-auto flex max-w-lg flex-wrap items-center justify-between gap-3">
            <AuthBackButton
              href={subjectHubAfterExitHref}
              label={`Back to ${subjectTitle(subject)} practice`}
              replace
            />
            <button
              type="button"
              onClick={() => router.push(pyqSetupFromRunHref)}
              className="text-sm font-medium text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline"
            >
              PYQ setup
            </button>
          </div>
        </div>
        <div className="mx-auto max-w-lg px-4 py-16 text-center">
          <p className="text-sm font-medium text-slate-800">{loadError ?? "Session missing."}</p>
          <p className="mt-2 text-sm text-slate-600">
            Configure a new set from setup, or return to practice when you are done here.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => router.push(pyqSetupFromRunHref)}
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              Configure PYQ
            </button>
            <button
              type="button"
              onClick={() => router.replace(subjectHubAfterExitHref)}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Exit without configuring
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "result" && result) {
    return (
      <div className="min-h-screen bg-slate-50 exam-session-shell">
        <PyqResultPanel
          subject={subject}
          result={result}
          onReattemptWrong={() => void reattemptWrong()}
          onBackModes={() => router.replace(subjectHubAfterExitHref)}
        />
      </div>
    );
  }

  if (!q) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-red-600">
        Unable to load this question.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 exam-session-shell">
      <PyqSessionBar
        showTimer={bundle.showTimer}
        elapsedSeconds={elapsed}
        currentIndex={currentIndex}
        total={questionCount}
        onExit={() => setLeaveOpen(true)}
      />

      <LeavePracticeModal
        open={leaveOpen}
        onCancel={() => setLeaveOpen(false)}
        onConfirm={() => router.replace(subjectHubAfterExitHref)}
      />

      {phase === "submitting" ? (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-white/60 backdrop-blur-[1px]">
          <p className="rounded-xl border border-slate-200 bg-white px-6 py-4 text-sm font-medium text-slate-800 shadow-lg">
            Saving results…
          </p>
        </div>
      ) : null}

      <div className="mx-auto max-w-6xl px-4 py-8">
        <p className="mb-6 text-sm text-slate-500">
          {subjectTitle(subject)} · PYQ ·{" "}
          <span className="text-slate-700">
            Q{currentIndex + 1} of {questionCount}
          </span>
          <span className="ml-2 text-xs text-slate-400">Keys: ← → navigate · M mark</span>
        </p>

        {submitError ? (
          <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {submitError}
          </p>
        ) : null}

        <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
          <div className="space-y-6">
            <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
              <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                  {q.topic}
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                  {q.year}
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                  {q.difficulty}
                </span>
              </div>
              <h1 className="text-lg font-semibold leading-relaxed text-slate-900 md:text-xl">
                {q.questionText}
              </h1>
              <div className="mt-8 space-y-3">
                {q.options.map((label, idx) => {
                  const selected = answers[currentIndex] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => pickOption(idx)}
                      className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border px-4 py-4 text-left text-sm transition-all md:text-base ${
                        selected
                          ? "border-primary bg-primary/5 text-slate-900 ring-2 ring-primary/25"
                          : "border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50/80"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                          selected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-slate-300 text-slate-500"
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </article>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="cursor-pointer rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={currentIndex >= questionCount - 1}
                onClick={() => setCurrentIndex((i) => Math.min(questionCount - 1, i + 1))}
                className="cursor-pointer rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
              <button
                type="button"
                onClick={() =>
                  setMarked((prev) => {
                    const next = [...prev];
                    next[currentIndex] = !next[currentIndex];
                    return next;
                  })
                }
                className={`cursor-pointer rounded-full border px-5 py-2 text-sm font-medium transition-colors ${
                  marked[currentIndex]
                    ? "border-amber-400 bg-amber-50 text-amber-950"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {marked[currentIndex] ? "Unmark review" : "Mark for review"}
              </button>
              <button
                type="button"
                onClick={() => void submit()}
                disabled={phase === "submitting"}
                className="ml-auto cursor-pointer rounded-full bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                Submit
              </button>
            </div>
          </div>

          <aside className="lg:sticky lg:top-28 lg:self-start">
            <PyqSidebarGrid
              total={questionCount}
              currentIndex={currentIndex}
              answers={answers}
              marked={marked}
              onSelect={setCurrentIndex}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}
