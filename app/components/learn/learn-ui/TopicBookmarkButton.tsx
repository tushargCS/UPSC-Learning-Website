"use client";

import { useCallback, useEffect, useState } from "react";

type Props = {
  storageKey: string;
};

export function TopicBookmarkButton({ storageKey }: Props) {
  const [on, setOn] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setOn(raw === "1");
    } catch {
      setOn(false);
    }
    setReady(true);
  }, [storageKey]);

  const toggle = useCallback(() => {
    setOn((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(storageKey, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }, [storageKey]);

  return (
    <button
      type="button"
      disabled={!ready}
      onClick={toggle}
      className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
        on
          ? "border-amber-300 bg-amber-50 text-amber-900"
          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
      }`}
      aria-pressed={on}
      title={on ? "Remove bookmark" : "Bookmark topic"}
    >
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
        <path d="M6 2h12v20l-6-4-6 4V2z" strokeLinejoin="round" />
      </svg>
      <span className="hidden sm:inline">{on ? "Bookmarked" : "Bookmark"}</span>
    </button>
  );
}
