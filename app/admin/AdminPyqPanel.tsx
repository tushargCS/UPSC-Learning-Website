"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { PYQ_CSV_TEMPLATE } from "@/lib/adminCsvTemplates";
import { adminSubjectSuccessMessage } from "@/lib/adminSuccessMessage";
import { subjectTitle } from "@/lib/practiceTypes";
import { AdminCsvImportSection } from "@/app/admin/AdminCsvImportSection";
import { AdminSubjectControls } from "@/app/admin/AdminSubjectControls";
import { ErrorAlert } from "@/app/components/ui/ErrorAlert";
import { apiFetch, readApiClientError } from "@/lib/apiClient";
import { useAdminInteractionLock } from "@/hooks/useAdminInteractionLock";
import { useAdminSubject } from "@/hooks/useAdminSubject";
import { useSubjectScopedFetch } from "@/hooks/useSubjectScopedFetch";

type Row = {
  id: string;
  subject: PracticeSubjectSlug;
  topic: string;
  year: number;
  difficulty: string;
  questionText: string;
  options: [string, string, string, string];
  correctAnswer: string;
  explanation: string;
  isActive: boolean;
  createdAt: string;
};

type Difficulty = "easy" | "medium" | "hard";

type FormState = {
  topic: string;
  year: number;
  difficulty: Difficulty;
  questionText: string;
  opt0: string;
  opt1: string;
  opt2: string;
  opt3: string;
  correctAnswer: string;
  explanation: string;
};

const emptyForm = (): FormState => ({
  topic: "",
  year: new Date().getFullYear(),
  difficulty: "medium",
  questionText: "",
  opt0: "",
  opt1: "",
  opt2: "",
  opt3: "",
  correctAnswer: "A",
  explanation: "",
});

const EMPTY_ROWS: Row[] = [];

export function AdminPyqPanel() {
  const { subject, setSubject } = useAdminSubject();
  const fetchRows = useCallback(async (activeSubject: PracticeSubjectSlug, signal: AbortSignal) => {
    const data = await apiFetch<{ questions?: Row[] }>(
      `/api/admin/pyq/questions?subject=${encodeURIComponent(activeSubject)}`,
      { signal },
    );
    return data.questions ?? [];
  }, []);

  const {
    data: rows,
    loading,
    error: loadError,
    reload,
    clearError: clearLoadError,
  } = useSubjectScopedFetch(subject, EMPTY_ROWS, fetchRows);

  const [error, setError] = useState<string | null>(null);
  const [errorHint, setErrorHint] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [mutating, setMutating] = useState(false);
  const locked = useAdminInteractionLock(loading, mutating);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [form, setForm] = useState<FormState>(emptyForm);
  const [editing, setEditing] = useState<Row | null>(null);
  const [editForm, setEditForm] = useState<FormState>(emptyForm);

  useEffect(() => {
    setForm(emptyForm());
    setEditing(null);
    setError(null);
    setErrorHint(null);
    clearLoadError();
  }, [subject, clearLoadError]);

  const displayError = error ?? loadError;

  useEffect(() => {
    setForm(emptyForm());
  }, [subject]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (locked) return;
    setMessage(null);
    setError(null);
    setErrorHint(null);
    setMutating(true);
    const options: [string, string, string, string] = [
      form.opt0,
      form.opt1,
      form.opt2,
      form.opt3,
    ];
    try {
      await apiFetch("/api/admin/pyq/questions", {
        method: "POST",
        body: JSON.stringify({
          subject,
          topic: form.topic,
          year: form.year,
          difficulty: form.difficulty,
          questionText: form.questionText,
          options,
          correctAnswer: form.correctAnswer,
          explanation: form.explanation,
        }),
      });
      setMessage(adminSubjectSuccessMessage("PYQ added", subject));
      setForm(emptyForm());
      await reload();
    } catch (e) {
      const { message, hint } = readApiClientError(e, "Could not create question.");
      setError(message);
      setErrorHint(hint);
    } finally {
      setMutating(false);
    }
  };

  const openEdit = (r: Row) => {
    setEditing(r);
    setEditForm({
      topic: r.topic,
      year: r.year,
      difficulty: r.difficulty as Difficulty,
      questionText: r.questionText,
      opt0: r.options[0],
      opt1: r.options[1],
      opt2: r.options[2],
      opt3: r.options[3],
      correctAnswer: r.correctAnswer,
      explanation: r.explanation,
    });
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || locked) return;
    setMessage(null);
    setError(null);
    setErrorHint(null);
    setMutating(true);
    const options: [string, string, string, string] = [
      editForm.opt0,
      editForm.opt1,
      editForm.opt2,
      editForm.opt3,
    ];
    try {
      await apiFetch(`/api/admin/pyq/questions/${editing.id}`, {
        method: "PUT",
        body: JSON.stringify({
          subject,
          topic: editForm.topic,
          year: editForm.year,
          difficulty: editForm.difficulty,
          questionText: editForm.questionText,
          options,
          correctAnswer: editForm.correctAnswer,
          explanation: editForm.explanation,
          isActive: editing.isActive,
        }),
      });
      setEditing(null);
      setMessage(adminSubjectSuccessMessage("PYQ updated", subject));
      await reload();
    } catch (e) {
      const { message, hint } = readApiClientError(e, "Could not update question.");
      setError(message);
      setErrorHint(hint);
    } finally {
      setMutating(false);
    }
  };

  const toggle = async (r: Row) => {
    if (locked) return;
    setError(null);
    setErrorHint(null);
    setMutating(true);
    try {
      await apiFetch(
        `/api/admin/pyq/questions/${r.id}?subject=${encodeURIComponent(subject)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ isActive: !r.isActive }),
        },
      );
      await reload();
    } catch (e) {
      const { message, hint } = readApiClientError(e, "Could not toggle active state.");
      setError(message);
      setErrorHint(hint);
    } finally {
      setMutating(false);
    }
  };

  const remove = async (r: Row) => {
    if (locked) return;
    if (!window.confirm("Delete this PYQ from the bank?")) return;
    setError(null);
    setErrorHint(null);
    setMutating(true);
    try {
      await apiFetch(
        `/api/admin/pyq/questions/${r.id}?subject=${encodeURIComponent(subject)}`,
        { method: "DELETE" },
      );
      setMessage(adminSubjectSuccessMessage("PYQ deleted", subject));
      await reload();
    } catch (e) {
      const { message, hint } = readApiClientError(e, "Could not delete question.");
      setError(message);
      setErrorHint(hint);
    } finally {
      setMutating(false);
    }
  };

  const previewPayload = useMemo(() => {
    const options: [string, string, string, string] = [
      form.opt0,
      form.opt1,
      form.opt2,
      form.opt3,
    ];
    return { ...form, options };
  }, [form]);

  return (
    <div className="bg-zinc-50 text-zinc-900">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <header className="mb-10 border-b border-zinc-200 pb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">PYQ question bank</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Create and curate previous-year style items used by the PYQ practice engine.
          </p>
        </header>

        {displayError ? (
          <ErrorAlert message={displayError} hint={errorHint} className="mb-6" />
        ) : null}
        {message ? (
          <div className="mb-6 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            {message}
          </div>
        ) : null}

        <AdminSubjectControls
          subject={subject}
          onSubjectChange={setSubject}
          onRefresh={() => void reload()}
          loading={loading}
          disabled={mutating}
        />

        <AdminCsvImportSection
          description="Upload a CSV to bulk-add PYQ items. Subject defaults to your selection above; add a subject column only to override per row."
          templateCsv={PYQ_CSV_TEMPLATE}
          templateFilename="pyq-bank-template.csv"
          importUrl="/api/admin/pyq/questions/import"
          importBody={{ subject }}
          onImported={() => void reload()}
        />

        <section className="mb-10">
          <h2 className="text-lg font-medium text-zinc-900">Existing questions</h2>
          {loading ? (
            <p className="mt-2 text-sm text-zinc-500">Loading…</p>
          ) : rows.length === 0 ? (
            <p className="mt-2 text-sm text-zinc-500">No PYQs for this subject yet.</p>
          ) : (
            <div
              className="mt-3 max-h-[60vh] min-h-0 overflow-y-auto overscroll-y-contain rounded-lg border border-zinc-200 bg-white [scrollbar-gutter:stable] pr-2"
              tabIndex={0}
              role="region"
              aria-label="Existing questions list"
            >
              <ul className="divide-y divide-zinc-100">
                {rows.map((r) => (
                  <li
                    key={r.id}
                    className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-zinc-900 line-clamp-2">{r.questionText}</p>
                    <p className="mt-1 text-xs text-zinc-500">
                      {r.topic} · {r.year} · {r.difficulty} ·{" "}
                      <span className={r.isActive ? "text-emerald-700" : "text-zinc-400"}>
                        {r.isActive ? "active" : "inactive"}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="rounded-md border border-zinc-200 px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-50"
                      onClick={() => openEdit(r)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="rounded-md border border-zinc-200 px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-50"
                      onClick={() => void toggle(r)}
                    >
                      {r.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      type="button"
                      className="rounded-md border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                      onClick={() => void remove(r)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
              </ul>
            </div>
          )}
        </section>

        <section className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-lg font-medium text-zinc-900">Add question</h2>
          <form className="mt-4 space-y-3" onSubmit={create}>
            <input
              required
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
              placeholder="Topic (e.g. Constitutional bodies)"
              value={form.topic}
              onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))}
            />
            <div className="flex flex-wrap gap-3">
              <input
                type="number"
                required
                className="w-28 rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                value={form.year}
                onChange={(e) => setForm((f) => ({ ...f, year: Number(e.target.value) }))}
              />
              <select
                className="rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                value={form.difficulty}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    difficulty: e.target.value as Difficulty,
                  }))
                }
              >
                <option value="easy">easy</option>
                <option value="medium">medium</option>
                <option value="hard">hard</option>
              </select>
              <select
                className="rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                value={form.correctAnswer}
                onChange={(e) => setForm((f) => ({ ...f, correctAnswer: e.target.value }))}
              >
                {["A", "B", "C", "D"].map((L) => (
                  <option key={L} value={L}>
                    Correct {L}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              required
              rows={3}
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
              placeholder="Question text"
              value={form.questionText}
              onChange={(e) => setForm((f) => ({ ...f, questionText: e.target.value }))}
            />
            {(["opt0", "opt1", "opt2", "opt3"] as const).map((k, i) => (
              <input
                key={k}
                required
                className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                placeholder={`Option ${String.fromCharCode(65 + i)}`}
                value={form[k]}
                onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))}
              />
            ))}
            <textarea
              rows={3}
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
              placeholder="Explanation"
              value={form.explanation}
              onChange={(e) => setForm((f) => ({ ...f, explanation: e.target.value }))}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={locked}
                className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-40"
              >
                {mutating ? "Saving…" : "Save question"}
              </button>
              <button
                type="button"
                className="rounded-md border border-zinc-200 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50"
                onClick={() => setPreviewOpen(true)}
              >
                Preview
              </button>
            </div>
          </form>
        </section>

        {previewOpen ? (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 p-4 sm:items-center">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 shadow-lg">
              <h3 className="text-lg font-medium text-zinc-900">Preview</h3>
              <p className="mt-4 text-sm font-medium text-zinc-900">{previewPayload.questionText}</p>
              <ul className="mt-4 space-y-2 text-sm text-zinc-800">
                {previewPayload.options.map((o, i) => (
                  <li key={i}>
                    <span className="font-semibold">{String.fromCharCode(65 + i)}.</span> {o}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-zinc-500">
                Marked correct: {previewPayload.correctAnswer} · Subject {subjectTitle(subject)}
              </p>
              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  className="rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50"
                  onClick={() => setPreviewOpen(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {editing && !loading ? (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 p-4 sm:items-center">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 shadow-lg">
              <h3 className="text-lg font-medium text-zinc-900">Edit question</h3>
              <form className="mt-4 space-y-3" onSubmit={saveEdit}>
                <input
                  required
                  className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                  value={editForm.topic}
                  onChange={(e) => setEditForm((f) => ({ ...f, topic: e.target.value }))}
                />
                <div className="flex flex-wrap gap-3">
                  <input
                    type="number"
                    required
                    className="w-28 rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                    value={editForm.year}
                    onChange={(e) => setEditForm((f) => ({ ...f, year: Number(e.target.value) }))}
                  />
                  <select
                    className="rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                    value={editForm.difficulty}
                    onChange={(e) =>
                      setEditForm((f) => ({
                        ...f,
                        difficulty: e.target.value as Difficulty,
                      }))
                    }
                  >
                    <option value="easy">easy</option>
                    <option value="medium">medium</option>
                    <option value="hard">hard</option>
                  </select>
                  <select
                    className="rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                    value={editForm.correctAnswer}
                    onChange={(e) => setEditForm((f) => ({ ...f, correctAnswer: e.target.value }))}
                  >
                    {["A", "B", "C", "D"].map((L) => (
                      <option key={L} value={L}>
                        Correct {L}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  required
                  rows={3}
                  className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                  value={editForm.questionText}
                  onChange={(e) => setEditForm((f) => ({ ...f, questionText: e.target.value }))}
                />
                {(["opt0", "opt1", "opt2", "opt3"] as const).map((k, i) => (
                  <input
                    key={k}
                    required
                    className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                    placeholder={`Option ${String.fromCharCode(65 + i)}`}
                    value={editForm[k]}
                    onChange={(e) => setEditForm((f) => ({ ...f, [k]: e.target.value }))}
                  />
                ))}
                <textarea
                  rows={3}
                  className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                  value={editForm.explanation}
                  onChange={(e) => setEditForm((f) => ({ ...f, explanation: e.target.value }))}
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    className="rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50"
                    onClick={() => setEditing(null)}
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
    </div>
  );
}
