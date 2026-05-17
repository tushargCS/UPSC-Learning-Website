"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import type { PracticeQuestion, PracticeSubjectSlug } from "@/lib/practiceTypes";
import { subjectTitle } from "@/lib/practiceTypes";
import { apiFetch, getClientErrorMessage } from "@/lib/apiClient";
import {
  TEST_DURATION_SECONDS,
  TEST_QUESTION_COUNT,
} from "@/lib/testExamData";
import { shuffleQuestionOptionsForSession } from "@/lib/shuffleQuestionSession";
import type { TestSessionResponse, TestSubmitResult } from "@/lib/testSessionTypes";
import { LeavePracticeModal } from "@/app/components/practice/LeavePracticeModal";
import { PracticeStickyBar } from "@/app/components/practice/PracticeStickyBar";
import { TestGenerationLoading } from "@/app/components/test/TestGenerationLoading";
import { TestQuestionPalette } from "@/app/components/test/TestQuestionPalette";
import { TestResultPanel } from "@/app/components/test/TestResultPanel";
import { ExamMobileBottomBar } from "@/app/components/exam/ExamMobileBottomBar";
import { ExamPaletteSheet } from "@/app/components/exam/ExamPaletteSheet";
import { AuthBackButton } from "@/app/components/auth/AuthBackButton";
import { AuthPromptPanel } from "@/app/components/auth/AuthPromptPanel";

type Props = { subject: PracticeSubjectSlug };

type Phase = "instructions" | "generating" | "active" | "submitting" | "result";

export function TestExamClient({ subject }: Props) {
  const router = useRouter();
  const { status } = useSession();
  const [phase, setPhase] = useState<Phase>("instructions");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [rawQuestions, setRawQuestions] = useState<PracticeQuestion[]>([]);
  const [loadedCount, setLoadedCount] = useState(0);
  const [genProgress, setGenProgress] = useState(0);
  const [genError, setGenError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<TestSubmitResult | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [marked, setMarked] = useState<boolean[]>([]);
  const extendingRef = useRef(false);
  const sessionKeyRef = useRef(`${Date.now()}-${Math.random().toString(36).slice(2)}`);

  const questions = useMemo(
    () =>
      shuffleQuestionOptionsForSession(
        rawQuestions,
        `${sessionKeyRef.current}-${subject}-test`,
      ),
    [rawQuestions, subject],
  );

  const questionCount = questions.length;

  const [seconds, setSeconds] = useState(TEST_DURATION_SECONDS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const finishedRef = useRef(false);
  const markedRef = useRef(marked);

  useEffect(() => {
    if (questionCount === 0) return;
    setAnswers((prev) =>
      prev.length === questionCount ? prev : Array(questionCount).fill(null),
    );
    setMarked((prev) =>
      prev.length === questionCount ? prev : Array(questionCount).fill(false),
    );
  }, [questionCount]);

  const answersRef = useRef(answers);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);
  useEffect(() => {
    markedRef.current = marked;
  }, [marked]);

  const mergeSession = useCallback((data: TestSessionResponse) => {
    setSessionId(data.sessionId);
    setLoadedCount(data.loadedCount);
    setRawQuestions(data.questions);
    const pct = Math.min(95, (data.loadedCount / data.total) * 90 + 5);
    setGenProgress((p) => Math.max(p, pct));
    if (data.status === "ready" && data.loadedCount >= data.total) {
      setGenProgress(100);
    }
  }, []);

  const extendSession = useCallback(
    async (sid: string) => {
      if (extendingRef.current) return;
      extendingRef.current = true;
      try {
        const data = await apiFetch<TestSessionResponse>("/api/test/session", {
          method: "POST",
          body: JSON.stringify({ subject, sessionId: sid, action: "extend" }),
        });
        mergeSession(data);
        if (data.loadedCount < data.total) {
          extendingRef.current = false;
          void extendSession(sid);
        }
      } catch {
        extendingRef.current = false;
      }
    },
    [subject, mergeSession],
  );

  const finalize = useCallback(async () => {
    if (finishedRef.current || !sessionId || questionCount === 0) return;
    finishedRef.current = true;
    setPhase("submitting");
    setSubmitError(null);

    const elapsed =
      startedAt !== null
        ? Math.max(0, Math.floor((Date.now() - startedAt) / 1000))
        : TEST_DURATION_SECONDS - seconds;

    try {
      const payload = await apiFetch<TestSubmitResult>("/api/test/submit", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          subject,
          answers: answersRef.current,
          markedForReview: markedRef.current,
          timeTakenSeconds: elapsed,
        }),
      });
      setResult(payload);
      setPhase("result");
      window.dispatchEvent(new CustomEvent("local-performance-updated"));
    } catch (e) {
      finishedRef.current = false;
      setSubmitError(getClientErrorMessage(e, "Failed to submit test."));
      setPhase("active");
    }
  }, [sessionId, questionCount, subject, startedAt, seconds]);

  useEffect(() => {
    if (phase !== "active") return;
    const id = window.setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === "active" && seconds === 0 && questionCount > 0) {
      void finalize();
    }
  }, [phase, seconds, finalize, questionCount]);

  useEffect(() => {
    if (phase !== "active") return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [phase]);

  const startTest = () => {
    void (async () => {
      setGenError(null);
      setGenProgress(0);
      setPhase("generating");
      setRawQuestions([]);
      setLoadedCount(0);
      extendingRef.current = false;

      try {
        const data = await apiFetch<TestSessionResponse>("/api/test/session", {
          method: "POST",
          body: JSON.stringify({ subject }),
        });
        sessionKeyRef.current = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        mergeSession(data);

        const fake = window.setInterval(() => {
          setGenProgress((p) => (p >= 92 ? p : p + 0.4));
        }, 120);

        if (data.loadedCount < data.total) {
          void extendSession(data.sessionId);
        }

        let count = data.loadedCount;
        while (count < data.total) {
          await new Promise((r) => window.setTimeout(r, 1500));
          try {
            const polled = await apiFetch<TestSessionResponse>(
              `/api/test/session?sessionId=${encodeURIComponent(data.sessionId)}`,
            );
            count = polled.loadedCount;
            mergeSession(polled);
            if (polled.loadedCount < polled.total && !extendingRef.current) {
              void extendSession(data.sessionId);
            }
          } catch {
            /* keep polling */
          }
        }

        window.clearInterval(fake);
        setGenProgress(100);
        await new Promise((r) => window.setTimeout(r, 400));
        finishedRef.current = false;
        setSeconds(TEST_DURATION_SECONDS);
        setStartedAt(Date.now());
        setCurrentIndex(0);
        setAnswers(Array(data.total).fill(null));
        setMarked(Array(data.total).fill(false));
        setPhase("active");
      } catch (e) {
        setGenError(
          getClientErrorMessage(
            e,
            "Could not reach the server. Check your connection and try again.",
          ),
        );
        setPhase("instructions");
      }
    })();
  };

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  const answeredCount = answers.filter((a) => a !== null).length;

  const pickOption = (opt: number) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[currentIndex] = opt;
      return next;
    });
  };

  const clearResponse = () => {
    setAnswers((prev) => {
      const next = [...prev];
      next[currentIndex] = null;
      return next;
    });
  };

  const toggleMark = () => {
    setMarked((prev) => {
      const next = [...prev];
      next[currentIndex] = !next[currentIndex];
      return next;
    });
  };

  const submit = () => {
    void finalize();
  };

  const q = questions[currentIndex];
  const durMin = Math.floor(TEST_DURATION_SECONDS / 60);
  const expectedCount = TEST_QUESTION_COUNT;

  if (status === "loading") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4 text-sm text-slate-600">
        Checking your session…
      </div>
    );
  }

  if (status !== "authenticated") {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="border-b border-slate-200 bg-white px-4 py-3">
          <AuthBackButton href="/" label="Back to home" />
        </div>
        <div className="flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center gap-4 px-4 py-12">
          <AuthPromptPanel
            intent="test"
            returnTo={`/test/${subject}`}
            onCancel={() => router.push("/")}
          />
        </div>
      </div>
    );
  }

  if (phase === "generating") {
    return (
      <TestGenerationLoading
        progress={genProgress}
        loadedCount={loadedCount}
        total={TEST_QUESTION_COUNT}
      />
    );
  }

  if (phase === "instructions") {
    return (
      <div className="min-h-[70vh] bg-slate-50 px-4 py-12">
        <div className="mx-auto max-w-2xl rounded-2xl border border-gray-200 bg-white p-8 shadow-md md:p-10">
          <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
            Full test · {subjectTitle(subject)}
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900 md:text-3xl">
            Before you begin
          </h1>
          <ul className="mt-8 list-disc space-y-3 pl-5 text-slate-700">
            <li>
              This assessment has{" "}
              <strong>{expectedCount} multiple-choice questions</strong> for {subjectTitle(subject)}{" "} .
            </li>
            <li>
              You have <strong>{durMin} minutes</strong> (1 minute per question). The timer starts
              when your AI paper is ready.
            </li>
            <li>
              Questions are <strong>generated by AI</strong> for your subject. Explanations are
              prepared after you submit.
            </li>
            <li>
              Use the palette to jump between questions. Mark items for review, clear responses, and
              submit when ready (unanswered items count as incorrect).
            </li>
            <li>
              Your attempt is saved to the <strong>progress calendar</strong> (test activity only).
            </li>
            <li>Do not refresh or close the tab during the attempt; you may see a browser warning.</li>
          </ul>
          {genError ? (
            <p className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {genError}
            </p>
          ) : null}
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <AuthBackButton href="/" label="Back to dashboard" />
            <button
              type="button"
              onClick={startTest}
              className="cursor-pointer rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
            >
              Start test
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === "submitting") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-lg font-semibold text-slate-900">Submitting your test</p>
          <p className="mt-2 text-sm text-slate-600">
            Generating AI explanations and saving your attempt…
          </p>
          <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full w-2/3 animate-practice-shimmer rounded-full bg-emerald-500" />
          </div>
        </div>
      </div>
    );
  }

  if (phase === "result") {
    if (!result) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-gray-500">
          Loading results…
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-slate-50">
        <TestResultPanel subject={subject} result={result} />
      </div>
    );
  }

  if (!q) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-red-600">
        Unable to load test questions.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 exam-session-shell">
      <PracticeStickyBar
        mm={mm}
        ss={ss}
        currentIndex={currentIndex}
        total={questionCount}
        onExit={() => setLeaveOpen(true)}
      />

      <LeavePracticeModal
        open={leaveOpen}
        title="Leave full test?"
        message="Your timer will keep running if you stay away. Leaving now discards this attempt's progress on this page."
        confirmLabel="Leave test"
        onCancel={() => setLeaveOpen(false)}
        onConfirm={() => router.push("/")}
      />

      <ExamPaletteSheet open={paletteOpen} onClose={() => setPaletteOpen(false)}>
        <TestQuestionPalette
          total={TEST_QUESTION_COUNT}
          loadedCount={loadedCount}
          currentIndex={currentIndex}
          answers={answers}
          marked={marked}
          onSelect={(i) => {
            setCurrentIndex(i);
            setPaletteOpen(false);
          }}
        />
      </ExamPaletteSheet>

      <ExamMobileBottomBar
        currentIndex={currentIndex}
        total={questionCount}
        canPrev={currentIndex > 0}
        canNext={currentIndex < questionCount - 1}
        marked={marked[currentIndex] ?? false}
        onPrev={() => setCurrentIndex((i) => Math.max(0, i - 1))}
        onNext={() => setCurrentIndex((i) => Math.min(questionCount - 1, i + 1))}
        onMark={toggleMark}
        onSubmit={submit}
        onOpenPalette={() => setPaletteOpen(true)}
      />

      <div className="mx-auto max-w-6xl px-3 py-4 sm:px-4 sm:py-6">
        <p className="mb-4 text-xs text-gray-500 sm:mb-6 sm:text-sm">
          {subjectTitle(subject)} · Full test · Answered{" "}
          <span className="font-medium text-slate-700">{answeredCount}</span>/{questionCount}
        </p>

        <div className="grid gap-6 lg:grid-cols-[1fr_minmax(0,300px)] lg:gap-8">
          <div className="min-w-0 space-y-4 sm:space-y-6">
            <article className="rounded-2xl border border-gray-200 bg-white p-4 shadow-md sm:p-6 md:p-8">
              <h1 className="text-base font-semibold leading-relaxed text-slate-900 sm:text-lg md:text-xl">
                {q.prompt}
              </h1>
              <div className="mt-8 space-y-3">
                {q.options.map((label, idx) => {
                  const selected = answers[currentIndex] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => pickOption(idx)}
                      className={`flex w-full min-h-12 cursor-pointer items-start gap-3 rounded-xl border px-3 py-3.5 text-left text-sm transition-all active:scale-[0.99] sm:px-4 sm:py-4 sm:text-base ${
                        selected
                          ? "border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/30"
                          : "border-gray-200 bg-white text-slate-800 hover:border-emerald-200 hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold sm:h-6 sm:w-6 ${
                          selected
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-gray-300 text-gray-500"
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="min-w-0 flex-1 leading-snug">{label}</span>
                    </button>
                  );
                })}
              </div>
            </article>

            {submitError ? (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {submitError}
              </p>
            ) : null}

            <div className="flex gap-2 lg:hidden">
              <button
                type="button"
                onClick={clearResponse}
                className="min-h-11 flex-1 rounded-xl border border-gray-200 text-sm font-medium text-slate-700"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={toggleMark}
                className={`min-h-11 flex-1 rounded-xl border text-sm font-medium ${
                  marked[currentIndex]
                    ? "border-amber-400 bg-amber-50 text-amber-900"
                    : "border-gray-200 text-slate-700"
                }`}
              >
                {marked[currentIndex] ? "Unmark" : "Mark review"}
              </button>
            </div>

            <div className="hidden flex-wrap items-center gap-3 lg:flex">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="cursor-pointer rounded-full border border-gray-200 px-5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={currentIndex >= questionCount - 1}
                onClick={() =>
                  setCurrentIndex((i) => Math.min(questionCount - 1, i + 1))
                }
                className="cursor-pointer rounded-full border border-gray-200 px-5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
              <button
                type="button"
                onClick={toggleMark}
                className={`cursor-pointer rounded-full border px-5 py-2 text-sm font-medium transition-colors ${
                  marked[currentIndex]
                    ? "border-amber-400 bg-amber-50 text-amber-900"
                    : "border-gray-200 text-slate-700 hover:bg-white"
                }`}
              >
                {marked[currentIndex] ? "Unmark review" : "Mark for review"}
              </button>
              <button
                type="button"
                onClick={clearResponse}
                className="cursor-pointer rounded-full border border-gray-200 px-5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-white"
              >
                Clear response
              </button>
              <button
                type="button"
                onClick={submit}
                className="ml-auto cursor-pointer rounded-full bg-emerald-600 px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
              >
                Submit test
              </button>
            </div>
          </div>

          <aside className="hidden lg:sticky lg:top-[calc(var(--exam-bar-height)+1rem)] lg:block lg:self-start">
            <TestQuestionPalette
              total={TEST_QUESTION_COUNT}
              loadedCount={loadedCount}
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
