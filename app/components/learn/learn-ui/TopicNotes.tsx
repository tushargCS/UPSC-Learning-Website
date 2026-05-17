"use client";

import { useCallback, useEffect, useState } from "react";

type Props = {
  storageKey: string;
};

export function TopicNotes({ storageKey }: Props) {
  const [value, setValue] = useState("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      setValue(localStorage.getItem(storageKey) ?? "");
    } catch {
      setValue("");
    }
    setHydrated(true);
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(storageKey, value);
      } catch {
        /* ignore */
      }
    }, 400);
    return () => window.clearTimeout(t);
  }, [value, storageKey, hydrated]);

  const onChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value);
  }, []);

  return (
    <section className="mt-10 rounded-2xl border border-slate-200/90 bg-slate-50/80 p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">Your notes</h3>
        <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Saved locally</span>
      </div>
      <textarea
        value={value}
        onChange={onChange}
        placeholder="Capture mnemonics, links, or doubts…"
        rows={4}
        className="mt-3 w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 shadow-inner transition-colors duration-200 placeholder:text-slate-400 focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      />
    </section>
  );
}
