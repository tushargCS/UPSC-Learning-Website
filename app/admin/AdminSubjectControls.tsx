"use client";

import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { PRACTICE_SUBJECTS, subjectTitle } from "@/lib/practiceTypes";

type Props = {
  subject: PracticeSubjectSlug;
  onSubjectChange: (next: PracticeSubjectSlug) => void;
  onRefresh?: () => void;
  loading?: boolean;
  /** When true, blocks subject changes and refresh (e.g. during mutations). */
  disabled?: boolean;
};

export function AdminSubjectControls({
  subject,
  onSubjectChange,
  onRefresh,
  loading = false,
  disabled = false,
}: Props) {
  const locked = loading || disabled;
  return (
    <div className="mb-4 space-y-3">
      <div
        className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-950"
        role="status"
      >
        Active subject: <strong>{subjectTitle(subject).toUpperCase()}</strong>
        <span className="text-indigo-700"> ({subject})</span>
        {loading ? (
          <span className="ml-2 text-indigo-600">— loading data…</span>
        ) : disabled ? (
          <span className="ml-2 text-indigo-600">— saving…</span>
        ) : null}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-xs font-medium uppercase tracking-wide text-zinc-500">
            Subject
          </label>
          <select
            className="mt-1 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50"
            value={subject}
            disabled={locked}
            onChange={(e) => onSubjectChange(e.target.value as PracticeSubjectSlug)}
          >
            {PRACTICE_SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {subjectTitle(s)}
              </option>
            ))}
          </select>
        </div>
        {onRefresh ? (
          <button
            type="button"
            className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
            onClick={onRefresh}
            disabled={locked}
          >
            Refresh
          </button>
        ) : null}
      </div>
    </div>
  );
}
