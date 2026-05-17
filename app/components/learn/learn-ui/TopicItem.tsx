"use client";

import type { TopicProgressStatus } from "@/lib/topicProgressStatus";
import { GuestTopicStatusIcon } from "./GuestTopicStatusIcon";
import { TopicStatusIcon } from "./TopicStatusIcon";

type Props = {
  topicId: string;
  title: string;
  status: TopicProgressStatus;
  active: boolean;
  onSelect: (id: string) => void;
  setButtonRef?: (el: HTMLButtonElement | null) => void;
  /** When false, show locked-style icon; progress values are ignored for display. */
  progressEnabled: boolean;
};

export function TopicItem({
  topicId,
  title,
  status,
  active,
  onSelect,
  setButtonRef,
  progressEnabled,
}: Props) {
  return (
    <li>
      <button
        type="button"
        ref={setButtonRef}
        data-topic-id={topicId}
        onClick={() => onSelect(topicId)}
        className={`mt-1 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm transition-colors duration-200 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
          active
            ? "bg-indigo-50 text-indigo-950 ring-1 ring-indigo-200"
            : "text-slate-700 hover:bg-slate-100"
        } ${!progressEnabled ? "opacity-[0.92]" : ""}`}
      >
        {progressEnabled ? <TopicStatusIcon status={status} /> : <GuestTopicStatusIcon />}
        <span className="min-w-0 flex-1 font-medium leading-snug">{title}</span>
      </button>
    </li>
  );
}
