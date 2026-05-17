"use client";

import Link from "next/link";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { subjectTitle } from "@/lib/practiceTypes";
import type { TestSubmitResult } from "@/lib/testSessionTypes";

type Props = {
  subject: PracticeSubjectSlug;
  result: TestSubmitResult;
};

function optionLetter(index: number): string {
  return String.fromCharCode(65 + index);
}

export function TestResultPanel({ subject, result }: Props) {
  const {
    correct,
    incorrect,
    attempted,
    unattempted,
    total,
    accuracyPct,
    timeTakenSeconds,
    items,
  } = result;

  const mm = Math.floor(timeTakenSeconds / 60);
  const ss = timeTakenSeconds % 60;

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-8 sm:space-y-10 sm:py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Full mock · {subjectTitle(subject)}
        </p>
        <p className="mt-4 text-4xl font-semibold tabular-nums text-slate-900">
          {correct}
          <span className="text-2xl font-normal text-slate-400">/{total}</span>
        </p>
        <p className="mt-2 text-sm text-slate-600">
          Accuracy {accuracyPct}% · Time {mm}m {ss}s
        </p>
        <div className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-slate-500">Correct</p>
            <p className="text-xl font-semibold text-emerald-600">{correct}</p>
          </div>
          <div>
            <p className="text-slate-500">Incorrect</p>
            <p className="text-xl font-semibold text-rose-600">{incorrect}</p>
          </div>
          <div>
            <p className="text-slate-500">Attempted</p>
            <p className="text-xl font-semibold text-slate-800">{attempted}</p>
          </div>
          <div>
            <p className="text-slate-500">Unattempted</p>
            <p className="text-xl font-semibold text-slate-800">{unattempted}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => window.location.assign(`/test/${subject}`)}
          className="mt-8 w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
        >
          Take another test
        </button>
        <Link
          href="/"
          className="mt-3 inline-block text-sm text-slate-500 underline-offset-4 hover:text-slate-900 hover:underline"
        >
          Return to dashboard
        </Link>
      </div>

      <section>
        <h2 className="mb-4 text-sm font-semibold text-slate-900">Review</h2>
        <div className="space-y-3">
          {items.map((it, idx) => (
            <details
              key={`${it.questionId}-${idx}`}
              className="group rounded-xl border border-slate-200 bg-white shadow-sm open:ring-1 open:ring-slate-200"
              open={idx === 0}
            >
              <summary className="cursor-pointer list-none px-4 py-3 [&::-webkit-details-marker]:hidden">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-900">Q{idx + 1}</span>
                  <div className="flex items-center gap-2">
                    {it.markedForReview ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-900">
                        Review
                      </span>
                    ) : null}
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        it.isCorrect ? "bg-emerald-100 text-emerald-900" : "bg-rose-100 text-rose-900"
                      }`}
                    >
                      {it.isCorrect ? "Correct" : it.selectedIndex === null ? "Skipped" : "Incorrect"}
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-left text-sm text-slate-700">{it.prompt}</p>
              </summary>
              <div className="border-t border-slate-100 px-4 py-3 text-sm text-slate-700">
                <p>
                  Your answer:{" "}
                  <span className="font-semibold">
                    {it.selectedIndex !== null ? optionLetter(it.selectedIndex) : "— skipped"}
                  </span>{" "}
                  · Correct:{" "}
                  <span className="font-semibold">{optionLetter(it.correctIndex)}</span>
                </p>
                <ul className="mt-3 space-y-1.5">
                  {it.options.map((opt, i) => {
                    const isCorrect = i === it.correctIndex;
                    const isChosen = it.selectedIndex === i;
                    return (
                      <li
                        key={i}
                        className={`rounded-lg px-2 py-1.5 ${
                          isCorrect
                            ? "bg-emerald-50 text-emerald-950"
                            : isChosen
                              ? "bg-rose-50 text-rose-950"
                              : "text-slate-600"
                        }`}
                      >
                        <span className="font-semibold">{optionLetter(i)}.</span> {opt}
                      </li>
                    );
                  })}
                </ul>
                {it.explanation?.trim() ? (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{it.explanation}</p>
                ) : (
                  <p className="mt-3 text-sm italic text-slate-500">No explanation available.</p>
                )}
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}