"use client";

import { useEffect, useState } from "react";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { subjectTitle } from "@/lib/practiceTypes";
import { adminSubjectSuccessMessage } from "@/lib/adminSuccessMessage";
import { apiFetch, getClientErrorMessage } from "@/lib/apiClient";

export type AdminLessonRow = {
  id: number;
  slug: string;
  chapterId: number;
  title: string;
  headline: string;
  durationMin: number;
  videoUrl: string | null;
  paragraphs: string[];
  sortOrder: number;
};

type Props = {
  subject: PracticeSubjectSlug;
  chapterTitle: string;
  lessons: AdminLessonRow[];
  loading: boolean;
  locked: boolean;
  onReload: () => Promise<void>;
  onMessage: (msg: string) => void;
  onError: (msg: string) => void;
  onMutatingChange?: (mutating: boolean) => void;
};

function paragraphsToTextarea(paragraphs: string[]): string {
  return paragraphs.join("\n\n");
}

export function AdminLessonList({
  subject,
  chapterTitle,
  lessons,
  loading,
  locked,
  onReload,
  onMessage,
  onError,
  onMutatingChange,
}: Props) {
  const [editing, setEditing] = useState<AdminLessonRow | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editHeadline, setEditHeadline] = useState("");
  const [editVideo, setEditVideo] = useState("");
  const [editParagraphs, setEditParagraphs] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    setEditing(null);
  }, [subject, chapterTitle]);

  const interactionsDisabled = locked || loading || saving || deletingId !== null;

  const openEdit = (lesson: AdminLessonRow) => {
    if (interactionsDisabled) return;
    setEditing(lesson);
    setEditTitle(lesson.title);
    setEditHeadline(lesson.headline);
    setEditVideo(lesson.videoUrl ?? "");
    setEditParagraphs(paragraphsToTextarea(lesson.paragraphs));
  };

  const closeEdit = () => setEditing(null);

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || interactionsDisabled) return;
    setSaving(true);
    onMutatingChange?.(true);
    onError("");
    try {
      const paragraphs = editParagraphs
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean);
      await apiFetch(`/api/admin/lessons/${editing.id}`, {
        method: "PUT",
        body: JSON.stringify({
          subject,
          title: editTitle,
          headline: editHeadline,
          videoUrl: editVideo.trim() || null,
          paragraphs,
        }),
      });
      closeEdit();
      onMessage(adminSubjectSuccessMessage("Lesson updated", subject, editTitle));
      await onReload();
    } catch (err) {
      onError(getClientErrorMessage(err, "Could not update lesson."));
    } finally {
      setSaving(false);
      onMutatingChange?.(false);
    }
  };

  const deleteLesson = async (lesson: AdminLessonRow) => {
    if (interactionsDisabled) return;
    if (
      !window.confirm(
        `Delete lesson “${lesson.title}” from ${chapterTitle}? This cannot be undone.`,
      )
    ) {
      return;
    }
    setDeletingId(lesson.id);
    onMutatingChange?.(true);
    onError("");
    try {
      await apiFetch(
        `/api/admin/lessons/${lesson.id}?subject=${encodeURIComponent(subject)}`,
        { method: "DELETE" },
      );
      if (editing?.id === lesson.id) closeEdit();
      onMessage(adminSubjectSuccessMessage("Lesson deleted", subject, lesson.title));
      await onReload();
    } catch (err) {
      onError(getClientErrorMessage(err, "Could not delete lesson."));
    } finally {
      setDeletingId(null);
      onMutatingChange?.(false);
    }
  };

  const sorted = [...lessons].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <>
      <div className="mt-4 border-t border-zinc-100 pt-3">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500">
          Lessons in this chapter ({sorted.length})
        </p>

        {loading ? (
          <p className="text-sm text-zinc-400">Loading lessons…</p>
        ) : sorted.length === 0 ? (
          <p className="rounded-md border border-dashed border-zinc-200 bg-zinc-50 px-3 py-4 text-center text-sm text-zinc-500">
            No lessons yet. Add one below.
          </p>
        ) : (
          <ul
            className="max-h-72 space-y-2 overflow-y-auto overscroll-contain scroll-smooth pr-1"
            aria-label={`Lessons for ${chapterTitle}`}
          >
            {sorted.map((l) => (
              <li
                key={l.id}
                className="flex flex-col gap-2 rounded-lg border border-zinc-100 bg-zinc-50/80 px-3 py-2.5 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-zinc-900">{l.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-sm text-zinc-600">{l.headline}</p>
                  <p className="mt-1 text-xs text-zinc-400">
                    slug <code className="rounded bg-white px-1">{l.slug}</code> · sort {l.sortOrder}
                    {l.videoUrl ? (
                      <span className="ml-2 text-emerald-700">· has video</span>
                    ) : null}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
                    onClick={() => openEdit(l)}
                    disabled={interactionsDisabled}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                    onClick={() => void deleteLesson(l)}
                    disabled={interactionsDisabled || deletingId === l.id}
                  >
                    {deletingId === l.id ? "Deleting…" : "Delete"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {editing && !loading ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 p-4 sm:items-center">
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 shadow-lg"
            role="dialog"
            aria-labelledby="edit-lesson-title"
          >
            <h3 id="edit-lesson-title" className="text-lg font-medium text-zinc-900">
              Edit lesson
            </h3>
            <p className="mt-1 text-sm text-zinc-500">
              {subjectTitle(subject)} · {chapterTitle}
            </p>
            <form className="mt-4 space-y-3" onSubmit={saveEdit}>
              <div>
                <label className="block text-xs font-medium text-zinc-600">Title</label>
                <input
                  required
                  disabled={saving}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2 disabled:opacity-50"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600">
                  Headline / description
                </label>
                <input
                  required
                  disabled={saving}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2 disabled:opacity-50"
                  value={editHeadline}
                  onChange={(e) => setEditHeadline(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600">YouTube URL</label>
                <input
                  disabled={saving}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2 disabled:opacity-50"
                  placeholder="watch, embed, live, shorts, or youtu.be"
                  value={editVideo}
                  onChange={(e) => setEditVideo(e.target.value)}
                />
                <p className="mt-1 text-xs text-zinc-400">Leave empty to remove the video.</p>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600">Body paragraphs</label>
                <textarea
                  disabled={saving}
                  className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2 disabled:opacity-50"
                  rows={5}
                  value={editParagraphs}
                  onChange={(e) => setEditParagraphs(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  className="rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50"
                  onClick={closeEdit}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
                >
                  {saving ? "Saving…" : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
