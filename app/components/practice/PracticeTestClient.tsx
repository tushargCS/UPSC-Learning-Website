"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import type { PracticeModeSlug, PracticeQuestion, PracticeSubjectSlug } from "@/lib/practiceTypes";
import { modeTitle, subjectTitle } from "@/lib/practiceTypes";
import { apiFetch, getClientErrorMessage } from "@/lib/apiClient";
import { PRACTICE_TIMER_SECONDS } from "@/lib/practiceData";
import { shuffleQuestionOptionsForSession } from "@/lib/shuffleQuestionSession";
import { practiceSubjectToSelector } from "@/lib/practiceSubjectMap";
import { LeavePracticeModal } from "./LeavePracticeModal";
import { PracticeQuestionGrid } from "./PracticeQuestionGrid";
import {
  PracticeResultPanel,
  type PracticeReviewItem,
} from "./PracticeResultPanel";
import { PracticeStickyBar } from "./PracticeStickyBar";
import { PracticeSessionLoading } from "./PracticeSessionLoading";
import { AuthBackButton } from "@/app/components/auth/AuthBackButton";
import { AuthPromptPanel } from "@/app/components/auth/AuthPromptPanel";
import type { HybridSessionMeta } from "@/lib/hybridPracticeTypes";
import type { PracticeRunBundleV1 } from "@/lib/practiceScopeTypes";

type Props = {
  subject: PracticeSubjectSlug;
  mode: PracticeModeSlug;
  /** Pre-generated session from setup (topic/chapter-wise). Skips GET /api/questions. */
  scopedBundle?: PracticeRunBundleV1 | null;
};

type Phase = "active" | "result";

type LoadState = "loading" | "ready" | "error";

export function PracticeTestClient({ subject, mode, scopedBundle = null }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status } = useSession();
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rawQuestions, setRawQuestions] = useState<PracticeQuestion[]>([]);
  const [hybridMeta, setHybridMeta] = useState<HybridSessionMeta | null>(null);
  const sessionKeyRef = useRef(`${Date.now()}-${Math.random().toString(36).slice(2)}`);

  const questionsFetchTimeoutMs =
    mode === "topic-wise" || mode === "chapter-wise" ? 120_000 : 25_000;

  const [loadingSlowHint, setLoadingSlowHint] = useState(false);

  const questionsQueryString = useMemo(() => {
    const p = new URLSearchParams();
    p.set("subject", subject);
    p.set("mode", mode);
    const topic = searchParams.get("topic");
    const chapter = searchParams.get("chapter");
    const difficulty = searchParams.get("difficulty");
    if (topic) p.set("topic", topic);
    if (chapter) p.set("chapter", chapter);
    if (difficulty) p.set("difficulty", difficulty);
    return p.toString();
  }, [subject, mode, searchParams]);

  const returnToPracticeHref = useMemo(() => {
    const q = searchParams.toString();
    return q ? `/practice/${subject}/${mode}?${q}` : `/practice/${subject}/${mode}`;
  }, [searchParams, subject, mode]);

  const questions = useMemo(
    () =>
      shuffleQuestionOptionsForSession(
        rawQuestions,
        `${sessionKeyRef.current}-${subject}-${mode}`,
      ),
    [rawQuestions, subject, mode],
  );

  const questionCount = questions.length;

  useEffect(() => {
    if (status !== "authenticated") {
      return;
    }

    if (scopedBundle) {
      sessionKeyRef.current = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setRawQuestions(scopedBundle.questions);
      setHybridMeta(scopedBundle.hybrid ?? null);
      setLoadState("ready");
      setLoadError(null);
      return;
    }

    if (mode === "topic-wise" || mode === "chapter-wise") {
      setLoadError("Start practice from the setup screen to choose topics or chapters.");
      setLoadState("error");
      setRawQuestions([]);
      setHybridMeta(null);
      return;
    }

    let cancelled = false;
    setLoadState("loading");
    setLoadError(null);
    setHybridMeta(null);

    void (async () => {
      try {
        const payload = await apiFetch<{
          questions?: PracticeQuestion[];
          hybrid?: HybridSessionMeta;
        }>(`/api/questions?${questionsQueryString}`, { timeoutMs: questionsFetchTimeoutMs });
        if (cancelled) return;
        const list = payload.questions ?? [];
        if (list.length === 0) {
          setLoadError("No questions returned. Run database seed.");
          setLoadState("error");
          setRawQuestions([]);
          setHybridMeta(null);
          return;
        }
        sessionKeyRef.current = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        setRawQuestions(list);
        setHybridMeta(payload.hybrid ?? null);
        setLoadState("ready");
      } catch (e) {
        if (cancelled) return;
        setLoadError(
          getClientErrorMessage(
            e,
            "Could not reach the server in time. Check that `npm run dev` is running and try again.",
          ),
        );
        setLoadState("error");
        setRawQuestions([]);
        setHybridMeta(null);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [subject, mode, status, questionsQueryString, questionsFetchTimeoutMs, scopedBundle]);

  useEffect(() => {
    if (status !== "authenticated" || loadState !== "loading") {
      setLoadingSlowHint(false);
      return;
    }
    setLoadingSlowHint(false);
    const id = window.setTimeout(() => setLoadingSlowHint(true), 20_000);
    return () => {
      window.clearTimeout(id);
      setLoadingSlowHint(false);
    };
  }, [status, loadState, questionsQueryString, subject, mode]);

  const [phase, setPhase] = useState<Phase>("active");
  const [seconds, setSeconds] = useState(PRACTICE_TIMER_SECONDS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [incompleteError, setIncompleteError] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [score, setScore] = useState<{ correct: number; incorrect: number } | null>(
    null,
  );
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [reviewItems, setReviewItems] = useState<PracticeReviewItem[]>([]);
  const finishedRef = useRef(false);
  const performanceSavedRef = useRef(false);
  const secondsRef = useRef(seconds);

  useEffect(() => {
    if (questionCount === 0) return;
    setAnswers((prev) =>
      prev.length === questionCount ? prev : Array(questionCount).fill(null),
    );
    setCurrentIndex(0);
    setSeconds(PRACTICE_TIMER_SECONDS);
    setPhase("active");
    setScore(null);
    setReviewItems([]);
    setSecondsElapsed(0);
    setIncompleteError(false);
    finishedRef.current = false;
    performanceSavedRef.current = false;
  }, [questionCount, subject, mode]);

  const answersRef = useRef(answers);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    secondsRef.current = seconds;
  }, [seconds]);

  const finalize = useCallback(() => {
    if (finishedRef.current || questionCount === 0) return;
    finishedRef.current = true;
    const a = answersRef.current;
    let correct = 0;
    questions.forEach((q, i) => {
      if (a[i] === q.correctIndex) correct += 1;
    });
    setScore({
      correct,
      incorrect: questionCount - correct,
    });
    setSecondsElapsed(Math.max(0, PRACTICE_TIMER_SECONDS - secondsRef.current));
    setReviewItems(
      questions.map((q, i) => {
        const selectedIndex = a[i] ?? null;
        return {
          questionId: q.id,
          prompt: q.prompt,
          options: q.options,
          selectedIndex,
          correctIndex: q.correctIndex,
          isCorrect: selectedIndex === q.correctIndex,
          explanation: q.explanation ?? null,
          source: q.source,
        };
      }),
    );
    setPhase("result");
    setIncompleteError(false);
  }, [questions, questionCount]);

  useEffect(() => {
    if (phase !== "active" || loadState !== "ready") return;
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
  }, [phase, loadState]);

  useEffect(() => {
    if (phase === "active" && seconds === 0 && loadState === "ready" && questionCount > 0) {
      finalize();
    }
  }, [phase, seconds, finalize, loadState, questionCount]);

  useEffect(() => {
    if (phase !== "result" || !score || questionCount === 0) return;
    if (performanceSavedRef.current) return;
    if (status === "loading") return;

    const a = answersRef.current;
    const answersPayload = questions
      .map((q, i) => ({ q, selectedIndex: a[i] ?? null }))
      .filter(({ q }) => !q.id.startsWith("ai:"))
      .map(({ q, selectedIndex }) => ({
        bankQuestionId: Number(q.id),
        selectedIndex,
      }));

    performanceSavedRef.current = true;

    if (status !== "authenticated") return;

    void apiFetch("/api/performance", {
      method: "POST",
      body: JSON.stringify({
        subjectName: practiceSubjectToSelector(subject),
        score: score.correct,
        totalQuestions: questionCount,
        activityType: "Practice",
        answers: answersPayload,
      }),
    }).then(() => {
      window.dispatchEvent(new CustomEvent("local-performance-updated"));
    }).catch(() => {
      /* non-blocking */
    });
  }, [phase, score, questions, subject, questionCount, status]);

  useEffect(() => {
    if (phase !== "active") return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [phase]);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  const answeredCount = answers.filter((a) => a !== null).length;

  const pickOption = (opt: number) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[currentIndex] = opt;
      return next;
    });
    setIncompleteError(false);
  };

  const submit = () => {
    if (answers.some((a) => a === null)) {
      setIncompleteError(true);
      return;
    }
    finalize();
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
          <AuthBackButton
            href={`/practice/${subject}`}
            label="Back to practice"
            replace
          />
        </div>
        <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-4 py-12">
          <AuthPromptPanel
            intent="practice"
            returnTo={returnToPracticeHref}
            onCancel={() => router.push(`/practice/${subject}`)}
          />
        </div>
      </div>
    );
  }

  if (loadState === "loading") {
    const hybridLoading = mode === "topic-wise" || mode === "chapter-wise";
    return (
      <PracticeSessionLoading variant={hybridLoading ? "hybrid" : "bank"} showSlowHint={loadingSlowHint} />
    );
  }

  const isTopicOrChapterBank = mode === "topic-wise" || mode === "chapter-wise";

  if (loadState === "error" || questionCount === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <p className="text-sm font-medium text-red-700">{loadError ?? "Unable to load questions."}</p>
        {isTopicOrChapterBank ? (
          <>
            <p className="mt-3 text-sm text-slate-600">
              Topic-wise and chapter-wise sessions use your{" "}
              <strong className="font-medium text-slate-800">topic/chapter bank</strong> plus optional AI fill (about
              half from each when the bank has enough rows). Ensure{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">GROQ_API_KEY</code> (or{" "}
              <code className="text-xs">GEMINI_API_KEY</code>) is set on the server and restart{" "}
              <code className="text-xs">npm run dev</code> after changing env.
            </p>
            <Link
              href="/admin?tab=practice-bank"
              className="mt-4 inline-block text-sm font-semibold text-indigo-700 hover:underline"
            >
              Open admin (topic / chapter bank)
            </Link>
          </>
        ) : (
          <p className="mt-3 text-sm text-slate-600">
            From the project root run{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">npm run db:setup</code> to create tables and
            seed the question bank.
          </p>
        )}
        <div className="mt-6 flex justify-center">
          <AuthBackButton href={`/practice/${subject}`} />
        </div>
      </div>
    );
  }

  const q = questions[currentIndex];

  if (phase === "result") {
    if (!score) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-gray-500">
          Loading results…
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-slate-50">
        <PracticeResultPanel
          subject={subject}
          mode={mode}
          correct={score.correct}
          incorrect={score.incorrect}
          total={questionCount}
          secondsElapsed={secondsElapsed}
          items={reviewItems}
        />
      </div>
    );
  }

  if (!q) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-red-600">
        Unable to load questions for this mode.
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
        onCancel={() => setLeaveOpen(false)}
        onConfirm={() => router.push(`/practice/${subject}`)}
      />

      <div className="mx-auto max-w-6xl px-4 py-8">
        <p className="mb-6 text-sm text-gray-500">
          {subjectTitle(subject)} · {modeTitle(mode)} · Answered{" "}
          <span className="font-medium text-slate-700">{answeredCount}</span>/{questionCount}
        </p>

        {hybridMeta?.aiDegraded ? (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            <p className="font-medium">AI limit reached. Showing available questions instead.</p>
            <p className="mt-1 text-amber-900/90">
              Your bank questions are ready to practice. Try again later if you want fresh AI items.
            </p>
          </div>
        ) : hybridMeta && hybridMeta.aiRequested && !hybridMeta.aiConfigured ? (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            AI-assisted fill is unavailable (set <code className="text-xs">GROQ_API_KEY</code> or{" "}
            <code className="text-xs">GEMINI_API_KEY</code> on the server). This session uses the question bank only.
          </div>
        ) : null}

        <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
          <div className="space-y-6 transition-opacity duration-200">
            <article className="rounded-2xl border border-gray-200 bg-white p-6 shadow-md md:p-8">
              <h1 className="text-lg font-semibold leading-relaxed text-slate-900 md:text-xl">
                {q.prompt}
              </h1>
              {q.source === "ai" ? (
                <p className="mt-2 text-xs font-medium uppercase tracking-wide text-violet-700">
                  AI-generated practice item
                </p>
              ) : null}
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
                          ? "border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/30"
                          : "border-gray-200 bg-white text-slate-800 hover:border-emerald-200 hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                          selected
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-gray-300 text-gray-500"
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

            {incompleteError && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                All questions are required before submit. Please complete every item.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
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
                onClick={submit}
                className="ml-auto cursor-pointer rounded-full bg-emerald-600 px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
              >
                Submit test
              </button>
            </div>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <PracticeQuestionGrid
              total={questionCount}
              currentIndex={currentIndex}
              answers={answers}
              onSelect={setCurrentIndex}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}
