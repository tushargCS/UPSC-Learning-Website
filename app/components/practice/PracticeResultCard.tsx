"use client";

import Link from "next/link";
import type { PracticeModeSlug, PracticeSubjectSlug } from "@/lib/practiceTypes";
import { modeTitle, subjectTitle } from "@/lib/practiceTypes";

type Props = {
  subject: PracticeSubjectSlug;
  mode: PracticeModeSlug;
  correct: number;
  incorrect: number;
  total: number;
};

export function PracticeResultCard({
  subject,
  mode,
  correct,
  incorrect,
  total,
}: Props) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-md">
      <p className="text-sm font-medium uppercase tracking-wide text-gray-500">
        Result · {subjectTitle(subject)} · {modeTitle(mode)}
      </p>
      <p className="mt-4 text-4xl font-semibold tabular-nums text-slate-800">
        {correct}
        <span className="text-2xl font-normal text-gray-400">/{total}</span>
      </p>
      <div className="mt-8 flex justify-center gap-8 text-sm">
        <div>
          <p className="text-gray-500">Correct</p>
          <p className="text-xl font-semibold text-emerald-600">{correct}</p>
        </div>
        <div>
          <p className="text-gray-500">Incorrect</p>
          <p className="text-xl font-semibold text-rose-600">{incorrect}</p>
        </div>
      </div>
      <Link
        href={`/practice/${subject}`}
        className="mt-10 inline-flex w-full cursor-pointer items-center justify-center rounded-xl bg-emerald-600 py-3 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
      >
        Back to practice modes
      </Link>
      <Link
        href="/"
        className="mt-3 inline-block text-sm text-gray-500 underline-offset-4 hover:text-slate-800 hover:underline"
      >
        Return to dashboard
      </Link>
    </div>
  );
}
