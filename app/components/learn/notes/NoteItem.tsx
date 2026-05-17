"use client";

import { formatVideoTimestamp } from "@/lib/formatTimestamp";
import type { LectureNote } from "@/lib/noteTypes";

type Props = {
  note: LectureNote;
  active?: boolean;
  onJump: (timestamp: number) => void;
  onDelete?: (id: string) => void;
  deleting?: boolean;
};

export function NoteItem({ note, active, onJump, onDelete, deleting }: Props) {
  return (
    <li
      className={`group rounded-xl border transition-colors duration-200 ${
        active
          ? "border-indigo-300 bg-indigo-50/80 shadow-sm"
          : "border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/80"
      }`}
    >
      <button
        type="button"
        onClick={() => onJump(note.timestamp)}
        className="flex w-full items-start gap-3 px-3 py-3 text-left"
      >
        <span className="mt-0.5 shrink-0 rounded-md bg-slate-900 px-2 py-1 text-[11px] font-semibold tabular-nums text-amber-300">
          {formatVideoTimestamp(note.timestamp)}
        </span>
        <span className="min-w-0 flex-1 text-sm leading-relaxed text-slate-800">{note.content}</span>
      </button>
      {onDelete ? (
        <div className="flex justify-end border-t border-slate-100 px-2 py-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
          <button
            type="button"
            disabled={deleting}
            onClick={() => onDelete(note.id)}
            className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
          >
            Delete
          </button>
        </div>
      ) : null}
    </li>
  );
}
