"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { subjectTitle } from "@/lib/practiceTypes";
import { buildPyqSetupHref, PRACTICE_NAV_FROM } from "@/lib/practiceNavSource";

export type PyqSubmitItem = {
  questionId: string;
  topic: string;
  year: number;
  difficulty: string;
  questionText: string;
  options: [string, string, string, string];
  selectedIndex: number | null;
  selectedLetter: string | null;
  correctLetter: string;
  isCorrect: boolean;
  explanation: string;
};

export type PyqSubmitResponse = {
  score: number;
  total: number;
  accuracyPct: number;
  secondsElapsed: number;
  items: PyqSubmitItem[];
  topicAccuracy: { topic: string; correct: number; total: number; accuracyPct: number }[];
  weakTopics: string[];
  wrongQuestionIds: string[];
};

type Props = {
  subject: PracticeSubjectSlug;
  result: PyqSubmitResponse;
  onReattemptWrong: () => void;
  onBackModes: () => void;
};

export function PyqResultPanel({ subject, result, onReattemptWrong, onBackModes }: Props) {
  const router = useRouter();
  const wrong = result.wrongQuestionIds.length;

  const similarHref =
    result.weakTopics.length > 0
      ? buildPyqSetupHref(subject, {
          topics: result.weakTopics.slice(0, 3).join(","),
          from: PRACTICE_NAV_FROM.SUBJECT_MODES,
        })
      : buildPyqSetupHref(subject, { from: PRACTICE_NAV_FROM.SUBJECT_MODES });

  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Result · {subjectTitle(subject)} · PYQ
        </p>
        <p className="mt-4 text-4xl font-semibold tabular-nums text-slate-900">
          {result.score}
          <span className="text-2xl font-normal text-slate-400">/{result.total}</span>
        </p>
        <p className="mt-2 text-sm text-slate-600">
          Accuracy {result.accuracyPct}% · Time{" "}
          {Math.floor(result.secondsElapsed / 60)}m {result.secondsElapsed % 60}s
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {wrong > 0 ? (
            <button
              type="button"
              onClick={onReattemptWrong}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Reattempt wrong ({wrong})
            </button>
          ) : null}
          <Link
            href={similarHref}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Practice similar topics
          </Link>
          <button
            type="button"
            onClick={onBackModes}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            Back to modes
          </button>
        </div>
      </div>

      {result.topicAccuracy.length > 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">Accuracy by topic</h2>
          <ul className="mt-4 space-y-2">
            {result.topicAccuracy.map((t) => (
              <li
                key={t.topic}
                className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
              >
                <span className="font-medium text-slate-800">{t.topic}</span>
                <span className="tabular-nums text-slate-600">
                  {t.correct}/{t.total} · {t.accuracyPct}%
                </span>
              </li>
            ))}
          </ul>
          {result.weakTopics.length > 0 ? (
            <p className="mt-4 text-sm text-slate-600">
              <span className="font-medium text-slate-800">Focus next:</span>{" "}
              {result.weakTopics.join(", ")}.
            </p>
          ) : null}
        </section>
      ) : null}

      <section>
        <h2 className="mb-4 text-sm font-semibold text-slate-900">Review</h2>
        <div className="space-y-3">
          {result.items.map((it, idx) => (
            <details
              key={it.questionId}
              className="group rounded-xl border border-slate-200 bg-white shadow-sm open:ring-1 open:ring-slate-200"
            >
              <summary className="cursor-pointer list-none px-4 py-3 [&::-webkit-details-marker]:hidden">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-900">
                    Q{idx + 1}. {it.topic} · {it.year}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      it.isCorrect ? "bg-emerald-100 text-emerald-900" : "bg-rose-100 text-rose-900"
                    }`}
                  >
                    {it.isCorrect ? "Correct" : "Incorrect"}
                  </span>
                </div>
                <p className="mt-2 text-left text-sm text-slate-700">{it.questionText}</p>
              </summary>
              <div className="border-t border-slate-100 px-4 py-3 text-sm text-slate-700">
                <p>
                  Your answer:{" "}
                  <span className="font-semibold">{it.selectedLetter ?? "— skipped"}</span> ·
                  Correct: <span className="font-semibold">{it.correctLetter}</span>
                </p>
                <ul className="mt-3 space-y-1.5">
                  {it.options.map((opt, i) => {
                    const L = String.fromCharCode(65 + i);
                    const isCorrect = L === it.correctLetter;
                    const isChosen = it.selectedLetter === L;
                    return (
                      <li
                        key={L}
                        className={`rounded-lg px-2 py-1.5 ${
                          isCorrect
                            ? "bg-emerald-50 text-emerald-950"
                            : isChosen
                              ? "bg-rose-50 text-rose-950"
                              : "text-slate-600"
                        }`}
                      >
                        <span className="font-semibold">{L}.</span> {opt}
                      </li>
                    );
                  })}
                </ul>
                {it.explanation.trim() ? (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{it.explanation}</p>
                ) : null}
              </div>
            </details>
          ))}
        </div>
      </section>

      <div className="text-center">
        <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-center sm:gap-4">
          <button
            type="button"
            onClick={() => router.replace(`/practice/${subject}/pyq/setup`)}
            className="text-sm font-medium text-primary hover:underline"
          >
            New PYQ session
          </button>
          <span className="hidden text-slate-300 sm:inline" aria-hidden>
            ·
          </span>
          <button
            type="button"
            onClick={onBackModes}
            className="text-sm font-medium text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline"
          >
            Back to practice modes
          </button>
        </div>
      </div>
    </div>
  );
}
