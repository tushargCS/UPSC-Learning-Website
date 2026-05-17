"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatVideoTimestamp } from "@/lib/formatTimestamp";
import { NOTE_CONTENT_MAX } from "@/lib/noteTypes";
import { NoteItem } from "@/app/components/learn/notes/NoteItem";
import type { VideoPlayerHandle } from "@/app/components/learn/learn-ui/VideoPlayer";
import type { useNotes } from "@/hooks/useNotes";

type NotesApi = ReturnType<typeof useNotes>;

type Props = {
  courseId: string;
  lectureId: string;
  isAuthed: boolean;
  loginHref: string;
  videoRef: React.RefObject<VideoPlayerHandle | null>;
  notesApi: NotesApi;
  activeTimestamp?: number | null;
};

export function NotesPanel({
  courseId,
  lectureId,
  isAuthed,
  loginHref,
  videoRef,
  notesApi,
  activeTimestamp = null,
}: Props) {
  const { notes, loading, error, saving, createNote, deleteNote, hasNoteNear } = notesApi;

  const [draft, setDraft] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [pendingTimestamp, setPendingTimestamp] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const captureTimestamp = useCallback((): number | null => {
    const player = videoRef.current;
    if (!player?.isReady()) return null;
    return player.getCurrentTime();
  }, [videoRef]);

  const openComposer = useCallback(
    (timestamp?: number) => {
      if (!isAuthed) return;
      const t = timestamp ?? captureTimestamp();
      if (t === null) return;
      if (hasNoteNear(t)) return;
      setPendingTimestamp(t);
      setComposerOpen(true);
      setDraft("");
    },
    [isAuthed, captureTimestamp, hasNoteNear],
  );

  const closeComposer = useCallback(() => {
    setComposerOpen(false);
    setPendingTimestamp(null);
    setDraft("");
  }, []);

  const saveNote = useCallback(async () => {
    if (pendingTimestamp === null || !draft.trim()) return;
    const saved = await createNote(pendingTimestamp, draft);
    if (saved) closeComposer();
  }, [pendingTimestamp, draft, createNote, closeComposer]);

  const onJump = useCallback(
    (timestamp: number) => {
      videoRef.current?.seekTo(timestamp);
    },
    [videoRef],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      setDeletingId(id);
      await deleteNote(id);
      setDeletingId(null);
    },
    [deleteNote],
  );

  useEffect(() => {
    if (!composerOpen) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 50);
    return () => window.clearTimeout(t);
  }, [composerOpen]);

  useEffect(() => {
    closeComposer();
  }, [lectureId, closeComposer]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement)?.isContentEditable;

      if ((e.key === "n" || e.key === "b") && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        openComposer();
        return;
      }

      if (composerOpen && e.key === "Enter" && !e.shiftKey && typing) {
        e.preventDefault();
        void saveNote();
      }

      if (e.key === "Escape" && composerOpen) {
        closeComposer();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openComposer, composerOpen, saveNote, closeComposer]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Lecture notes</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Press <kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px]">N</kbd>{" "}
            to bookmark the current moment
          </p>
        </div>
        {isAuthed ? (
          <button
            type="button"
            onClick={() => openComposer()}
            disabled={saving}
            className="inline-flex items-center rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-indigo-700 disabled:opacity-60"
          >
            Add note
          </button>
        ) : (
          <a
            href={loginHref}
            className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-800 transition-colors hover:bg-indigo-100"
          >
            Log in to save notes
          </a>
        )}
      </div>

      {!isAuthed ? (
        <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/80 px-4 py-3 text-sm text-slate-600">
          Login to save notes — your timestamps will sync across devices.
        </p>
      ) : null}

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
          {error}
        </p>
      ) : null}

      {composerOpen && pendingTimestamp !== null ? (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 transition-opacity duration-200">
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
            At {formatVideoTimestamp(pendingTimestamp)}
          </p>
          <textarea
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value.slice(0, NOTE_CONTENT_MAX))}
            rows={3}
            placeholder="Write your note…"
            className="mt-2 w-full resize-y rounded-lg border border-indigo-200/80 bg-white px-3 py-2 text-sm text-slate-800 shadow-inner focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void saveNote()}
              disabled={saving || !draft.trim()}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              onClick={closeComposer}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-white/80"
            >
              Cancel
            </button>
            <span className="ml-auto text-[11px] text-slate-500">Enter to save · Esc to cancel</span>
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : notes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-10 text-center">
          <p className="text-sm font-medium text-slate-700">No notes yet</p>
          <p className="mt-1 text-xs text-slate-500">
            {isAuthed
              ? "Add a note while watching to jump back anytime."
              : "Sign in to start taking timestamped notes."}
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {notes.map((note) => (
            <NoteItem
              key={note.id}
              note={note}
              active={
                activeTimestamp !== null &&
                Math.abs(note.timestamp - activeTimestamp) < 0.5
              }
              onJump={onJump}
              onDelete={isAuthed ? handleDelete : undefined}
              deleting={deletingId === note.id}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
