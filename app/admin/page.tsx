"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { PRACTICE_SUBJECTS } from "@/lib/practiceTypes";
import { AdminPyqPanel } from "@/app/admin/AdminPyqPanel";
import { AdminPracticeBankPanel } from "@/app/admin/AdminPracticeBankPanel";
import { AdminPracticeScopePanel } from "@/app/admin/AdminPracticeScopePanel";
import { ErrorAlert } from "@/app/components/ui/ErrorAlert";
import { apiFetch, getClientErrorMessage } from "@/lib/apiClient";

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
  subjectId: number;
  title: string;
  description: string;
  sortOrder: number;
  lessons: LessonRow[];
};

function paragraphsFromTextarea(raw: string): string[] {
  return raw
    .split(/\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export default function AdminLearnPage() {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<
    "learn" | "practice-bank" | "practice-topics" | "practice-chapters" | "pyq"
  >("learn");
  useEffect(() => {
    const t = searchParams.get("tab");
    if (
      t === "learn" ||
      t === "practice-bank" ||
      t === "practice-topics" ||
      t === "practice-chapters" ||
      t === "pyq"
    ) {
      setTab(t);
    }
  }, [searchParams]);

  const [subject, setSubject] = useState<PracticeSubjectSlug>("polity");
  const [chapters, setChapters] = useState<ChapterRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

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
  }, [subject]);

  const loadChapters = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ chapters?: ChapterRow[] }>(
        `/api/chapters?subject=${encodeURIComponent(subject)}`,
      );
      setChapters(data.chapters ?? []);
    } catch (e) {
      setError(getClientErrorMessage(e, "Network error loading chapters."));
      setChapters([]);
    } finally {
      setLoading(false);
    }
  }, [subject]);

  useEffect(() => {
    void loadChapters();
  }, [loadChapters]);

  const nextChapterSort = useMemo(() => {
    if (chapters.length === 0) return 0;
    return Math.max(...chapters.map((c) => c.sortOrder)) + 1;
  }, [chapters]);

  useEffect(() => {
    setChSort(nextChapterSort);
  }, [nextChapterSort, subject]);

  useEffect(() => {
    const firstId = chapters[0]?.id;
    if (firstId !== undefined && lessonChapterId === "") {
      setLessonChapterId(firstId);
    }
  }, [chapters, lessonChapterId]);

  useEffect(() => {
    if (lessonChapterId === "" || typeof lessonChapterId !== "number") return;
    const ch = chapters.find((c) => c.id === lessonChapterId);
    const next = ch?.lessons.length
      ? Math.max(...ch.lessons.map((l) => l.sortOrder)) + 1
      : 0;
    setLessonSort(next);
  }, [lessonChapterId, chapters]);

  const createChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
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
      setMessage("Chapter created.");
      await loadChapters();
    } catch (e) {
      setError(getClientErrorMessage(e, "Could not create chapter."));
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
    if (!editingChapter) return;
    setMessage(null);
    setError(null);
    try {
      await apiFetch(`/api/admin/chapters/${editingChapter.id}`, {
        method: "PUT",
        body: JSON.stringify({
          title: editTitle,
          description: editDescription,
          sortOrder: editSort,
          slug: editSlug,
        }),
      });
      setEditingChapter(null);
      setMessage("Chapter updated.");
      await loadChapters();
    } catch (e) {
      setError(getClientErrorMessage(e, "Could not update chapter."));
    }
  };

  const deleteChapter = async (c: ChapterRow) => {
    if (!window.confirm(`Delete chapter “${c.title}” and all its lessons?`)) return;
    setMessage(null);
    setError(null);
    try {
      await apiFetch(`/api/admin/chapters/${c.id}`, { method: "DELETE" });
      setMessage("Chapter deleted.");
      if (lessonChapterId === c.id) setLessonChapterId("");
      await loadChapters();
    } catch (e) {
      setError(getClientErrorMessage(e, "Could not delete chapter."));
    }
  };

  const createLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lessonChapterId === "") {
      setError("Select a chapter for the lesson.");
      return;
    }
    setMessage(null);
    setError(null);
    const paragraphs = paragraphsFromTextarea(lessonParagraphs);
    try {
      await apiFetch("/api/admin/lessons", {
        method: "POST",
        body: JSON.stringify({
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
      setMessage("Lesson created.");
      await loadChapters();
    } catch (e) {
      setError(getClientErrorMessage(e, "Could not create lesson."));
    }
  };

  const selectedChapter = chapters.find((c) => c.id === lessonChapterId);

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

        {error ? <ErrorAlert message={error} className="mb-6" /> : null}
        {message ? (
          <div className="mb-6 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            {message}
          </div>
        ) : null}

        <section className="mb-12">
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wide text-zinc-500">
                Subject
              </label>
              <select
                className="mt-1 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                value={subject}
                onChange={(e) => setSubject(e.target.value as PracticeSubjectSlug)}
              >
                {PRACTICE_SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50"
              onClick={() => void loadChapters()}
            >
              Refresh
            </button>
          </div>

          <h2 className="text-lg font-medium text-zinc-900">Chapters</h2>
          {loading ? (
            <p className="mt-2 text-sm text-zinc-500">Loading…</p>
          ) : chapters.length === 0 ? (
            <p className="mt-2 text-sm text-zinc-500">No chapters for this subject yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-zinc-100 rounded-lg border border-zinc-200 bg-white">
              {chapters.map((c) => (
                <li key={c.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="font-medium text-zinc-900">{c.title}</div>
                    <div className="text-xs text-zinc-500">
                      id {c.id} · slug <code className="rounded bg-zinc-100 px-1">{c.slug}</code> · sort{" "}
                      {c.sortOrder}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="rounded-md border border-zinc-200 px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-50"
                      onClick={() => openEdit(c)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="rounded-md border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                      onClick={() => void deleteChapter(c)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={createChapter} className="mt-6 space-y-3 rounded-lg border border-zinc-200 bg-white p-4">
            <h3 className="text-sm font-medium text-zinc-800">New chapter</h3>
            <input
              required
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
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
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
            >
              Add chapter
            </button>
          </form>
        </section>

        <section>
          <h2 className="text-lg font-medium text-zinc-900">Lessons</h2>
          <div className="mt-3 rounded-lg border border-zinc-200 bg-white p-4">
            <label className="block text-xs font-medium uppercase tracking-wide text-zinc-500">
              Chapter
            </label>
            <select
              className="mt-1 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2 sm:max-w-md"
              value={lessonChapterId === "" ? "" : String(lessonChapterId)}
              onChange={(e) => setLessonChapterId(e.target.value ? Number(e.target.value) : "")}
            >
              {chapters.length === 0 ? (
                <option value="">No chapters</option>
              ) : (
                chapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} (#{c.id})
                  </option>
                ))
              )}
            </select>

            {selectedChapter ? (
              <ul className="mt-4 border-t border-zinc-100 pt-3 text-sm text-zinc-600">
                {selectedChapter.lessons.length === 0 ? (
                  <li className="text-zinc-400">No lessons in this chapter.</li>
                ) : (
                  selectedChapter.lessons.map((l) => (
                    <li key={l.id} className="border-b border-zinc-50 py-2 last:border-0">
                      <span className="font-medium text-zinc-800">{l.title}</span>
                      <span className="ml-2 text-xs text-zinc-400">
                        slug {l.slug} · sort {l.sortOrder}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            ) : null}
          </div>

          <form onSubmit={createLesson} className="mt-4 space-y-3 rounded-lg border border-zinc-200 bg-white p-4">
            <h3 className="text-sm font-medium text-zinc-800">New lesson</h3>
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
              placeholder="YouTube URL (optional)"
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
              disabled={chapters.length === 0}
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Add lesson
            </button>
          </form>
        </section>

        {editingChapter ? (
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
