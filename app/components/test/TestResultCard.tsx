"use client";

import Link from "next/link";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { subjectTitle } from "@/lib/practiceTypes";

type Props = {
  subject: PracticeSubjectSlug;
  correct: number;
  incorrect: number;
  total: number;
};

export function TestResultCard({ subject, correct, incorrect, total }: Props) {
  const retake = () => {
    window.location.assign(`/test/${subject}`);
  };

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-md">
      <p className="text-sm font-medium uppercase tracking-wide text-gray-500">
        Full test result · {subjectTitle(subject)}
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
          <p className="text-gray-500">Incorrect / unanswered</p>
          <p className="text-xl font-semibold text-rose-600">{incorrect}</p>
        </div>
      </div>
      <p className="mt-6 text-xs text-gray-500">
        Your score is saved to your performance calendar for this subject (Test).
      </p>
      <button
        type="button"
        onClick={retake}
        className="mt-8 w-full cursor-pointer rounded-xl bg-emerald-600 py-3 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
      >
        Take another test
      </button>
      <Link
        href="/"
        className="mt-3 inline-block text-sm text-gray-500 underline-offset-4 hover:text-slate-800 hover:underline"
      >
        Return to dashboard
      </Link>
    </div>
  );
}
