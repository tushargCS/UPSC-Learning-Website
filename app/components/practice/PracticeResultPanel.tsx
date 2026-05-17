"use client";

import Link from "next/link";
import type { PracticeModeSlug, PracticeQuestion, PracticeSubjectSlug } from "@/lib/practiceTypes";
import { modeTitle, subjectTitle } from "@/lib/practiceTypes";

export type PracticeReviewItem = {
  questionId: string;
  prompt: string;
  options: PracticeQuestion["options"];
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string | null;
  source?: PracticeQuestion["source"];
};

type Props = {
  subject: PracticeSubjectSlug;
  mode: PracticeModeSlug;
  correct: number;
  incorrect: number;
  total: number;
  secondsElapsed: number;
  items: PracticeReviewItem[];
};

function optionLetter(index: number): string {
  return String.fromCharCode(65 + index);
}

export function PracticeResultPanel({
  subject,
  mode,
  correct,
  incorrect,
  total,
  secondsElapsed,
  items,
}: Props) {
  const accuracyPct = total > 0 ? Math.round((correct / total) * 100) : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Result · {subjectTitle(subject)} · {modeTitle(mode)}
        </p>
        <p className="mt-4 text-4xl font-semibold tabular-nums text-slate-900">
          {correct}
          <span className="text-2xl font-normal text-slate-400">/{total}</span>
        </p>
        <p className="mt-2 text-sm text-slate-600">
          Accuracy {accuracyPct}% · Time {Math.floor(secondsElapsed / 60)}m{" "}
          {secondsElapsed % 60}s
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-6 text-sm">
          <div>
            <p className="text-slate-500">Correct</p>
            <p className="text-xl font-semibold text-emerald-600">{correct}</p>
          </div>
          <div>
            <p className="text-slate-500">Incorrect</p>
            <p className="text-xl font-semibold text-rose-600">{incorrect}</p>
          </div>
        </div>
        <Link
          href={`/practice/${subject}`}
          className="mt-8 inline-flex rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
        >
          Back to practice modes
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
                    {it.source === "ai" ? (
                      <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-800">
                        AI
                      </span>
                    ) : null}
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        it.isCorrect ? "bg-emerald-100 text-emerald-900" : "bg-rose-100 text-rose-900"
                      }`}
                    >
                      {it.isCorrect ? "Correct" : "Incorrect"}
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
                  <p className="mt-3 text-sm italic text-slate-500">No explanation provided for this item.</p>
                )}
              </div>
            </details>
          ))}
        </div>
      </section>

      <div className="text-center">
        <Link
          href="/"
          className="text-sm font-medium text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline"
        >
          Return to dashboard
        </Link>
      </div>
    </div>
  );
}
