"use client";

import { SELECTOR_SUBJECTS } from "@/models/selectorSubject";
import { useSubjectStore } from "../store/useSubjectStore";

export function SubjectTabs() {
  const selected = useSubjectStore((s) => s.selected);
  const setSelected = useSubjectStore((s) => s.setSelected);

  return (
    <nav id="subjects" className="w-full" aria-label="Subjects">
      <div className="mx-auto flex max-w-2xl justify-center rounded-xl bg-slate-100/90 p-1 ring-1 ring-slate-200/60">
        <div className="flex w-full gap-1 sm:inline-flex sm:w-auto">
          {SELECTOR_SUBJECTS.map((subject) => {
            const isActive = subject === selected;
            return (
              <button
                key={subject}
                type="button"
                onClick={() => setSelected(subject)}
                className={`relative min-h-10 flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition duration-200 ease-out sm:flex-none sm:px-6 ${
                  isActive
                    ? "bg-white text-primary shadow-sm ring-1 ring-slate-200/80"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {subject}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
