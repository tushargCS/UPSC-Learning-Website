"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { subjectTitle } from "@/lib/practiceTypes";
import { adminSubjectSuccessMessage } from "@/lib/adminSuccessMessage";
import { useAdminInteractionLock } from "@/hooks/useAdminInteractionLock";
import { isChapterForSubject } from "@/lib/subjectIds";
import { AdminPyqPanel } from "@/app/admin/AdminPyqPanel";
import { AdminPracticeBankPanel } from "@/app/admin/AdminPracticeBankPanel";
import { AdminPracticeScopePanel } from "@/app/admin/AdminPracticeScopePanel";
import { AdminLessonList } from "@/app/admin/AdminLessonList";
import { AdminSubjectControls } from "@/app/admin/AdminSubjectControls";
import { ErrorAlert } from "@/app/components/ui/ErrorAlert";
import { apiFetch, getClientErrorMessage } from "@/lib/apiClient";
import { useAdminSubject } from "@/hooks/useAdminSubject";
import { useSubjectScopedFetch } from "@/hooks/useSubjectScopedFetch";

type LessonRow = {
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

type ChapterRow = {
  id: number;
  slug: string;
  subject?: PracticeSubjectSlug;
  subjectId: number;
  title: string;
  description: string;
  sortOrder: number;
  lessons: LessonRow[];
};

const EMPTY_CHAPTERS: ChapterRow[] = [];

type AdminTab =
  | "learn"
  | "practice-bank"
  | "practice-topics"
  | "practice-chapters"
  | "pyq";

function parseAdminTab(raw: string | null): AdminTab {
  if (
    raw === "learn" ||
    raw === "practice-bank" ||
    raw === "practice-topics" ||
    raw === "practice-chapters" ||
    raw === "pyq"
  ) {
    return raw;
  }
  return "learn";
}

function paragraphsFromTextarea(raw: string): string[] {
  return raw
    .split(/\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export default function AdminLearnPage() {
  const searchParams = useSearchParams();
  const { subject, setSubject, setQueryParam } = useAdminSubject();
  const tab = parseAdminTab(searchParams.get("tab"));
  const setTab = (next: AdminTab) => setQueryParam("tab", next);

  const fetchChapters = useCallback(
    async (activeSubject: PracticeSubjectSlug, signal: AbortSignal) => {
      const data = await apiFetch<{ chapters?: ChapterRow[] }>(
        `/api/chapters?subject=${encodeURIComponent(activeSubject)}`,
        { signal },
      );
      return data.chapters ?? [];
    },
    [],
  );

  const {
    data: chapters,
    loading,
    error: loadError,
    reload: reloadChapters,
    clearError: clearLoadError,
  } = useSubjectScopedFetch(subject, EMPTY_CHAPTERS, fetchChapters);

  const scopedChapters = useMemo(
    () => chapters.filter((c) => isChapterForSubject(c, subject)),
    [chapters, subject],
  );

  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [mutating, setMutating] = useState(false);
  const locked = useAdminInteractionLock(loading, mutating);

  const [chTitle, setChTitle] = useState("");
  const [chDescription, setChDescription] = useState("");
  const [chSort, setChSort] = useState(0);
  const [chSlug, setChSlug] = useState("");

  const [editingChapter, setEditingChapter] = useState<ChapterRow | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editSort, setEditSort] = useState(0);
  const [editSlug, setEditSlug] = useState("");

  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonHeadline, setLessonHeadline] = useState("");
  const [lessonVideo, setLessonVideo] = useState("");
  const [lessonParagraphs, setLessonParagraphs] = useState("");
  const [lessonSort, setLessonSort] = useState(0);
  const [lessonChapterId, setLessonChapterId] = useState<number | "">("");

  useEffect(() => {
    setLessonChapterId("");
    setEditingChapter(null);
    setMessage(null);
    setError(null);
    clearLoadError();
  }, [subject, clearLoadError]);

  useEffect(() => {
    if (loading) {
      setLessonChapterId("");
      return;
    }
    if (scopedChapters.length === 0) {
      setLessonChapterId("");
      return;
    }
    const currentValid =
      typeof lessonChapterId === "number" &&
      scopedChapters.some((c) => c.id === lessonChapterId);
    if (!currentValid) {
      setLessonChapterId(scopedChapters[0]!.id);
    }
  }, [loading, scopedChapters, subject, lessonChapterId]);

  const nextChapterSort = useMemo(() => {
    if (scopedChapters.length === 0) return 0;
    return Math.max(...scopedChapters.map((c) => c.sortOrder)) + 1;
  }, [scopedChapters]);

  useEffect(() => {
    setChSort(nextChapterSort);
  }, [nextChapterSort, subject]);

  useEffect(() => {
    if (lessonChapterId === "" || typeof lessonChapterId !== "number") return;
    const ch = scopedChapters.find((c) => c.id === lessonChapterId);
    const next = ch?.lessons.length
      ? Math.max(...ch.lessons.map((l) => l.sortOrder)) + 1
      : 0;
    setLessonSort(next);
  }, [lessonChapterId, scopedChapters]);

  const displayError = error ?? loadError;

  const createChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (locked) return;
    setMessage(null);
    setError(null);
    setMutating(true);
    try {
      await apiFetch("/api/admin/chapters", {
        method: "POST",
        body: JSON.stringify({
          subject,
          title: chTitle,
          description: chDescription,
          sortOrder: chSort,
          ...(chSlug.trim() ? { slug: chSlug.trim() } : {}),
        }),
      });
      setChTitle("");
      setChDescription("");
      setChSlug("");
      setMessage(adminSubjectSuccessMessage("Chapter added", subject));
      await reloadChapters();
    } catch (e) {
      setError(getClientErrorMessage(e, "Could not create chapter."));
    } finally {
      setMutating(false);
    }
  };

  const openEdit = (c: ChapterRow) => {
    setEditingChapter(c);
    setEditTitle(c.title);
    setEditDescription(c.description);
    setEditSort(c.sortOrder);
    setEditSlug(c.slug);
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingChapter || locked) return;
    setMessage(null);
    setError(null);
    setMutating(true);
    try {
      await apiFetch(`/api/admin/chapters/${editingChapter.id}`, {
        method: "PUT",
        body: JSON.stringify({
          subject,
          title: editTitle,
          description: editDescription,
          sortOrder: editSort,
          slug: editSlug,
        }),
      });
      setEditingChapter(null);
      setMessage(adminSubjectSuccessMessage("Chapter updated", subject));
      await reloadChapters();
    } catch (e) {
      setError(getClientErrorMessage(e, "Could not update chapter."));
    } finally {
      setMutating(false);
    }
  };

  const deleteChapter = async (c: ChapterRow) => {
    if (locked) return;
    if (!window.confirm(`Delete chapter “${c.title}” and all its lessons?`)) return;
    setMessage(null);
    setError(null);
    setMutating(true);
    try {
      await apiFetch(
        `/api/admin/chapters/${c.id}?subject=${encodeURIComponent(subject)}`,
        { method: "DELETE" },
      );
      setMessage(adminSubjectSuccessMessage("Chapter deleted", subject));
      if (lessonChapterId === c.id) setLessonChapterId("");
      await reloadChapters();
    } catch (e) {
      setError(getClientErrorMessage(e, "Could not delete chapter."));
    } finally {
      setMutating(false);
    }
  };

  const createLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (locked) return;
    if (lessonChapterId === "") {
      setError(`Select a chapter for ${subjectTitle(subject)}.`);
      return;
    }
    const chapter = scopedChapters.find((c) => c.id === lessonChapterId);
    if (!chapter) {
      setError(
        `That chapter is not part of ${subjectTitle(subject)}. Wait for the list to load or pick another chapter.`,
      );
      return;
    }
    setMessage(null);
    setError(null);
    const paragraphs = paragraphsFromTextarea(lessonParagraphs);
    setMutating(true);
    try {
      await apiFetch("/api/admin/lessons", {
        method: "POST",
        body: JSON.stringify({
          subject,
          chapterId: lessonChapterId,
          title: lessonTitle,
          headline: lessonHeadline,
          videoUrl: lessonVideo.trim() || null,
          paragraphs,
          sortOrder: lessonSort,
        }),
      });
      setLessonTitle("");
      setLessonHeadline("");
      setLessonVideo("");
      setLessonParagraphs("");
      setMessage(adminSubjectSuccessMessage("Lesson added", subject, chapter.title));
      await reloadChapters();
    } catch (e) {
      setError(getClientErrorMessage(e, "Could not create lesson."));
    } finally {
      setMutating(false);
    }
  };

  const selectedChapter = scopedChapters.find((c) => c.id === lessonChapterId);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <div className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap gap-2 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setTab("learn")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === "learn"
                ? "bg-zinc-900 text-white"
                : "text-zinc-600 hover:bg-zinc-100"
            }`}
          >
            Learn curriculum
          </button>
          <button
            type="button"
            onClick={() => setTab("practice-topics")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === "practice-topics"
                ? "bg-zinc-900 text-white"
                : "text-zinc-600 hover:bg-zinc-100"
            }`}
          >
            Manage Topics
          </button>
          <button
            type="button"
            onClick={() => setTab("practice-chapters")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === "practice-chapters"
                ? "bg-zinc-900 text-white"
                : "text-zinc-600 hover:bg-zinc-100"
            }`}
          >
            Manage Chapters
          </button>
          <button
            type="button"
            onClick={() => setTab("practice-bank")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === "practice-bank"
                ? "bg-zinc-900 text-white"
                : "text-zinc-600 hover:bg-zinc-100"
            }`}
          >
            Question bank
          </button>
          <button
            type="button"
            onClick={() => setTab("pyq")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === "pyq"
                ? "bg-zinc-900 text-white"
                : "text-zinc-600 hover:bg-zinc-100"
            }`}
          >
            PYQ bank
          </button>
        </div>
      </div>
      {tab === "pyq" ? <AdminPyqPanel /> : null}
      {tab === "practice-bank" ? <AdminPracticeBankPanel /> : null}
      {tab === "practice-topics" ? <AdminPracticeScopePanel kind="topics" /> : null}
      {tab === "practice-chapters" ? <AdminPracticeScopePanel kind="chapters" /> : null}
      {tab === "learn" ? (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <header className="mb-10 border-b border-zinc-200 pb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Learn curriculum</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Signed in as an administrator. Manage chapters and lessons per subject.
          </p>
        </header>

        {displayError ? <ErrorAlert message={displayError} className="mb-6" /> : null}
        {message ? (
          <div className="mb-6 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            {message}
          </div>
        ) : null}

        <section className="mb-12">
          <AdminSubjectControls
            subject={subject}
            onSubjectChange={setSubject}
            onRefresh={() => void reloadChapters()}
            loading={loading}
            disabled={mutating}
          />

          <h2 className="text-lg font-medium text-zinc-900">Chapters</h2>
          {loading ? (
            <p className="mt-2 text-sm text-zinc-500">Loading…</p>
          ) : scopedChapters.length === 0 ? (
            <p className="mt-2 text-sm text-zinc-500">No chapters for {subjectTitle(subject)} yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-zinc-100 rounded-lg border border-zinc-200 bg-white">
              {scopedChapters.map((c) => (
                <li key={c.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="font-medium text-zinc-900">{c.title}</div>
                    <div className="text-xs text-zinc-500">
                      {subjectTitle(subject)} · id {c.id} · slug{" "}
                      <code className="rounded bg-zinc-100 px-1">{c.slug}</code> · sort {c.sortOrder}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="rounded-md border border-zinc-200 px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
                      onClick={() => openEdit(c)}
                      disabled={locked}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="rounded-md border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50 disabled:opacity-50"
                      onClick={() => void deleteChapter(c)}
                      disabled={locked}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <form
            onSubmit={createChapter}
            className="mt-6 space-y-3 rounded-lg border border-zinc-200 bg-white p-4"
            aria-busy={locked}
          >
            <h3 className="text-sm font-medium text-zinc-800">
              New chapter for {subjectTitle(subject)}
            </h3>
            <input
              required
              disabled={locked}
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2 disabled:opacity-50"
              placeholder="Title"
              value={chTitle}
              onChange={(e) => setChTitle(e.target.value)}
            />
            <textarea
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
              placeholder="Description"
              rows={2}
              value={chDescription}
              onChange={(e) => setChDescription(e.target.value)}
            />
            <div className="flex flex-wrap gap-3">
              <input
                type="number"
                className="w-28 rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                value={chSort}
                onChange={(e) => setChSort(Number(e.target.value))}
              />
              <input
                className="min-w-[12rem] flex-1 rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                placeholder="Optional slug override"
                value={chSlug}
                onChange={(e) => setChSlug(e.target.value)}
              />
            </div>
            <button
              type="submit"
              disabled={locked}
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {mutating ? "Saving…" : "Add chapter"}
            </button>
          </form>
        </section>

        <section>
          <h2 className="text-lg font-medium text-zinc-900">Lessons</h2>
          <div className="mt-3 rounded-lg border border-zinc-200 bg-white p-4">
            <label className="block text-xs font-medium uppercase tracking-wide text-zinc-500">
              Chapter ({subjectTitle(subject)})
            </label>
            <select
              className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2 sm:max-w-md"
              value={lessonChapterId === "" ? "" : String(lessonChapterId)}
              onChange={(e) => setLessonChapterId(e.target.value ? Number(e.target.value) : "")}
              disabled={locked || scopedChapters.length === 0}
            >
              {scopedChapters.length === 0 ? (
                <option value="">No chapters for this subject</option>
              ) : (
                scopedChapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} (#{c.id})
                  </option>
                ))
              )}
            </select>

            {selectedChapter ? (
              <AdminLessonList
                subject={subject}
                chapterTitle={selectedChapter.title}
                lessons={selectedChapter.lessons}
                loading={loading}
                locked={locked}
                onReload={reloadChapters}
                onMessage={setMessage}
                onError={(msg) => setError(msg || null)}
                onMutatingChange={setMutating}
              />
            ) : null}
          </div>

          <form onSubmit={createLesson} className="mt-4 space-y-3 rounded-lg border border-zinc-200 bg-white p-4">
            <h3 className="text-sm font-medium text-zinc-800">
              New lesson for {subjectTitle(subject)}
              {selectedChapter ? ` → ${selectedChapter.title}` : ""}
            </h3>
            <input
              required
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
              placeholder="Title"
              value={lessonTitle}
              onChange={(e) => setLessonTitle(e.target.value)}
            />
            <input
              required
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
              placeholder="Headline"
              value={lessonHeadline}
              onChange={(e) => setLessonHeadline(e.target.value)}
            />
            <input
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
              placeholder="YouTube URL — watch, embed, live, shorts, or youtu.be"
              value={lessonVideo}
              onChange={(e) => setLessonVideo(e.target.value)}
            />
            <textarea
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
              placeholder="Paragraphs — separate with blank lines or single newlines"
              rows={6}
              value={lessonParagraphs}
              onChange={(e) => setLessonParagraphs(e.target.value)}
            />
            <input
              type="number"
              className="w-28 rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
              value={lessonSort}
              onChange={(e) => setLessonSort(Number(e.target.value))}
            />
            <button
              type="submit"
              disabled={locked || scopedChapters.length === 0}
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {mutating ? "Saving…" : "Add lesson"}
            </button>
          </form>
        </section>

        {editingChapter && !loading ? (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 p-4 sm:items-center">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 shadow-lg">
              <h3 className="text-lg font-medium text-zinc-900">Edit chapter</h3>
              <form className="mt-4 space-y-3" onSubmit={saveEdit}>
                <input
                  required
                  className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
                <textarea
                  className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
                <input
                  className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                  placeholder="Slug"
                  value={editSlug}
                  onChange={(e) => setEditSlug(e.target.value)}
                />
                <input
                  type="number"
                  className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                  value={editSort}
                  onChange={(e) => setEditSort(Number(e.target.value))}
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    className="rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50"
                    onClick={() => setEditingChapter(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
                  >
                    Save
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : null}
      </div>
      ) : null}
    </div>
  );
}
