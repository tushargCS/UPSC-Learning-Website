"use client";

import type { LearnChapter } from "@/lib/learnCurriculum";
import type { TopicProgressStatus } from "@/lib/topicProgressStatus";
import { chapterProgressPercent } from "@/lib/topicProgress";
import { ProgressBar } from "./ProgressBar";
import { TopicItem } from "./TopicItem";

type Props = {
  chapter: LearnChapter;
  open: boolean;
  onToggle: () => void;
  activeTopicId: string | null;
  progress: Record<string, TopicProgressStatus>;
  onSelectTopic: (id: string) => void;
  registerTopicRef: (topicId: string, el: HTMLButtonElement | null) => void;
  progressEnabled: boolean;
};

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ease-out ${
        open ? "rotate-180" : ""
      }`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ChapterAccordion({
  chapter,
  open,
  onToggle,
  activeTopicId,
  progress,
  onSelectTopic,
  registerTopicRef,
  progressEnabled,
}: Props) {
  const pct = progressEnabled ? chapterProgressPercent(chapter, progress) : 0;

  return (
    <div className={`mb-1 ${!progressEnabled ? "opacity-[0.92]" : ""}`}>
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-start gap-2 rounded-lg px-2 py-2.5 text-left text-sm text-slate-800 transition-colors duration-200 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
      >
        <Chevron open={open} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug">{chapter.title}</span>
          {progressEnabled ? (
            <span className="mt-2 block">
              <ProgressBar value={pct} aria-label={`${chapter.title} progress`} />
            </span>
          ) : (
            <span className="mt-2 block h-2 rounded-full bg-slate-100" aria-hidden />
          )}
        </span>
      </button>
      {open && (
        <ul className="ml-1 border-l border-slate-200 pb-2 pl-3">
          {chapter.lessons.map((lesson) => (
            <TopicItem
              key={lesson.id}
              topicId={lesson.id}
              title={lesson.title}
              status={progress[lesson.id] ?? "not_started"}
              active={activeTopicId === lesson.id}
              onSelect={onSelectTopic}
              setButtonRef={(el) => registerTopicRef(lesson.id, el)}
              progressEnabled={progressEnabled}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
