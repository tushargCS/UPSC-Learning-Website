"use client";

import { useState } from "react";

type TabId = "overview" | "notes";

type Props = {
  overview: React.ReactNode;
  notes: React.ReactNode;
  defaultTab?: TabId;
};

export function LessonContentTabs({ overview, notes, defaultTab = "overview" }: Props) {
  const [tab, setTab] = useState<TabId>(defaultTab);

  return (
    <div className="mt-8">
      <div
        role="tablist"
        aria-label="Lesson content"
        className="flex gap-1 rounded-xl border border-slate-200/90 bg-slate-100/80 p-1"
      >
        {(
          [
            { id: "overview" as const, label: "Overview" },
            { id: "notes" as const, label: "Notes" },
          ] as const
        ).map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
              tab === id
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div key={tab} className="mt-6 transition-opacity duration-200" role="tabpanel">
        {tab === "overview" ? overview : notes}
      </div>
    </div>
  );
}
