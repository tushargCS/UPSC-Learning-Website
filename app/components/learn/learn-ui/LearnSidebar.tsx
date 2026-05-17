"use client";

import Link from "next/link";
import { useCallback, useMemo } from "react";
import type { LearnChapter } from "@/lib/learnCurriculum";
import { flattenLessonsIn } from "@/lib/learnCurriculum";
import type { TopicProgressStatus } from "@/lib/topicProgressStatus";
import { ProgressBar } from "./ProgressBar";
import { ChapterAccordion } from "./ChapterAccordion";

type Props = {
  subjectTitle: string;
  chapters: LearnChapter[];
  progress: Record<string, TopicProgressStatus>;
  expandedChapterIds: Set<string>;
  onToggleChapter: (chapterId: string) => void;
  activeTopicId: string | null;
  onSelectTopic: (id: string) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  registerTopicRef: (topicId: string, el: HTMLButtonElement | null) => void;
  progressEnabled: boolean;
  loginHref: string;
};

function MenuIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="18" x2="20" y2="18" />
    </svg>
  );
}

export function LearnSidebar({
  subjectTitle,
  chapters,
  progress,
  expandedChapterIds,
  onToggleChapter,
  activeTopicId,
  onSelectTopic,
  collapsed,
  onToggleCollapsed,
  registerTopicRef,
  progressEnabled,
  loginHref,
}: Props) {
  const all = useMemo(() => flattenLessonsIn(chapters), [chapters]);
  const subjectPct = useMemo(() => {
    if (!progressEnabled || all.length === 0) return 0;
    const done = all.filter((l) => progress[l.id] === "completed").length;
    return Math.round((done / all.length) * 100);
  }, [all, progress, progressEnabled]);

  const toggleOne = useCallback(
    (chapterId: string) => {
      onToggleChapter(chapterId);
    },
    [onToggleChapter],
  );

  if (collapsed) {
    return (
      <div
        className={`flex h-full min-h-0 w-12 shrink-0 flex-col items-center border-r border-slate-200/90 bg-white py-3 ${
          !progressEnabled ? "opacity-[0.92]" : ""
        }`}
      >
        <button
          type="button"
          onClick={onToggleCollapsed}
          className="rounded-lg p-2 text-slate-600 transition-colors duration-200 hover:bg-slate-100"
          title="Expand course outline"
          aria-label="Expand course outline"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {progressEnabled ? (
          <div className="mt-4 h-24 w-1.5 overflow-hidden rounded-full bg-slate-200" title={`Subject progress ${subjectPct}%`}>
            <div
              className="w-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ height: `${subjectPct}%` }}
            />
          </div>
        ) : (
          <div
            className="mt-4 h-24 w-1.5 rounded-full bg-slate-100"
            title="Sign in to track progress"
            aria-hidden
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`flex h-full min-h-0 w-[min(100%,18rem)] shrink-0 flex-col border-r border-slate-200/90 bg-white shadow-sm md:w-72 ${
        !progressEnabled ? "opacity-[0.92]" : ""
      }`}
    >
      <div className="sticky top-0 z-10 space-y-3 border-b border-slate-100 bg-white/95 px-3 py-4 backdrop-blur-sm">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Subject</p>
            <h2 className="mt-1 text-sm font-semibold leading-snug text-slate-900">{subjectTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="hidden shrink-0 rounded-lg p-2 text-slate-500 transition-colors duration-200 hover:bg-slate-100 md:inline-flex"
            title="Collapse outline"
            aria-label="Collapse outline"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        {progressEnabled ? (
          <div>
            <ProgressBar value={subjectPct} aria-label="Overall subject progress" />
            <p className="mt-1.5 text-xs text-slate-500">Topic progress across this subject</p>
          </div>
        ) : (
          <p className="rounded-lg bg-slate-50 px-2.5 py-2 text-xs leading-snug text-slate-600">
            <Link href={loginHref} className="font-semibold text-indigo-700 underline-offset-2 hover:underline">
              Log in
            </Link>{" "}
            to track your progress.
          </p>
        )}
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-2 py-2" aria-label="Chapters and topics">
        {chapters.map((chapter) => (
          <ChapterAccordion
            key={chapter.id}
            chapter={chapter}
            open={expandedChapterIds.has(chapter.id)}
            onToggle={() => toggleOne(chapter.id)}
            activeTopicId={activeTopicId}
            progress={progress}
            onSelectTopic={onSelectTopic}
            registerTopicRef={registerTopicRef}
            progressEnabled={progressEnabled}
          />
        ))}
      </nav>
    </div>
  );
}

export function LearnSidebarMobileToggle({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      className="inline-flex rounded-lg p-2 text-slate-600 transition-colors duration-200 hover:bg-slate-100 md:hidden"
      aria-label="Open course outline"
      onClick={onOpen}
    >
      <MenuIcon />
    </button>
  );
}
