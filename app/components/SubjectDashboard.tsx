"use client";

import { useSubjectStore } from "../store/useSubjectStore";
import { PerformanceFooter } from "./PerformanceFooter";
import { StudyModeCards } from "./home/StudyModeCards";

export function SubjectDashboard() {
  const subject = useSubjectStore((s) => s.selected);

  return (
    <div className="space-y-6">
      <header
        key={subject}
        className="space-y-2 animate-tab-content-in"
        aria-live="polite"
      >
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">
          {subject}
        </h2>
        <p className="text-sm leading-relaxed text-slate-600 md:text-base">
          Pick how you want to study — content, drills, or a full mock for this paper.
        </p>
      </header>

      <div key={`cards-${subject}`} className="animate-tab-content-in">
        <StudyModeCards subject={subject} />
      </div>

      <PerformanceFooter selectedSubject={subject} />
    </div>
  );
}
