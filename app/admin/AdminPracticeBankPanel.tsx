"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { PracticeBankAdminMode } from "@/lib/practiceBankAdminTypes";
import { isPracticeBankAdminMode } from "@/lib/practiceBankAdminTypes";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { PRACTICE_BANK_CSV_TEMPLATE } from "@/lib/adminCsvTemplates";
import { adminSubjectSuccessMessage } from "@/lib/adminSuccessMessage";
import { subjectTitle } from "@/lib/practiceTypes";
import { AdminCsvImportSection } from "@/app/admin/AdminCsvImportSection";
import { AdminSubjectControls } from "@/app/admin/AdminSubjectControls";
import { ErrorAlert } from "@/app/components/ui/ErrorAlert";
import { apiFetch, getClientErrorMessage } from "@/lib/apiClient";
import { useAdminInteractionLock } from "@/hooks/useAdminInteractionLock";
import { useAdminSubject } from "@/hooks/useAdminSubject";
import { useSubjectScopedFetch } from "@/hooks/useSubjectScopedFetch";

type Row = {
  id: number;
  prompt: string;
  options: [string, string, string, string];
  correctAnswer: number;
  explanation: string | null;
  sortOrder: number;
  topicId: string | null;
  chapterSlug: string | null;
  context: string;
};

type FormState = {
  prompt: string;
  opt0: string;
  opt1: string;
  opt2: string;
  opt3: string;
  correctIndex: number;
  explanation: string;
  topicId: string;
  chapterSlug: string;
};

const emptyForm = (): FormState => ({
  prompt: "",
  opt0: "",
  opt1: "",
  opt2: "",
  opt3: "",
  correctIndex: 0,
  explanation: "",
  topicId: "",
  chapterSlug: "",
});

const EMPTY_ROWS: Row[] = [];

function parseBankMode(raw: string | null): PracticeBankAdminMode {
  if (raw && isPracticeBankAdminMode(raw)) return raw;
  return "topic-wise";
}

export function AdminPracticeBankPanel() {
  const searchParams = useSearchParams();
  const { subject, setSubject, setQueryParam } = useAdminSubject();
  const mode = parseBankMode(searchParams.get("mode"));
  const setMode = (next: PracticeBankAdminMode) => setQueryParam("mode", next);
  const fetchRows = useCallback(
    async (activeSubject: PracticeSubjectSlug, signal: AbortSignal) => {
      const data = await apiFetch<{ questions?: Row[] }>(
        `/api/admin/practice-bank?subject=${encodeURIComponent(activeSubject)}&mode=${encodeURIComponent(mode)}`,
        { signal },
      );
      return data.questions ?? [];
    },
    [mode],
  );

  const {
    data: rows,
    loading,
    error: loadError,
    reload,
    clearError: clearLoadError,
  } = useSubjectScopedFetch(subject, EMPTY_ROWS, fetchRows, [mode]);

  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [mutating, setMutating] = useState(false);
  const locked = useAdminInteractionLock(loading, mutating);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editing, setEditing] = useState<Row | null>(null);
  const [editForm, setEditForm] = useState<FormState>(emptyForm);

  useEffect(() => {
    setForm(emptyForm());
    setEditing(null);
    setError(null);
    clearLoadError();
  }, [subject, mode, clearLoadError]);

  const displayError = error ?? loadError;
  const modeLabel = mode === "topic-wise" ? "Topic-wise" : "Chapter-wise";

  const rowToEditForm = (r: Row): FormState => ({
    prompt: r.prompt,
    opt0: r.options[0],
    opt1: r.options[1],
    opt2: r.options[2],
    opt3: r.options[3],
    correctIndex: r.correctAnswer,
    explanation: r.explanation ?? "",
    topicId: r.topicId ?? "",
    chapterSlug: r.chapterSlug ?? "",
  });

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (locked) return;
    setMessage(null);
    setError(null);
    setMutating(true);
    const options: [string, string, string, string] = [form.opt0, form.opt1, form.opt2, form.opt3];
    try {
      await apiFetch("/api/admin/practice-bank", {
        method: "POST",
        body: JSON.stringify({
          subject,
          mode,
          prompt: form.prompt,
          options,
          correctIndex: form.correctIndex,
          explanation: form.explanation.trim() || null,
          topicId: form.topicId.trim() || null,
          chapterSlug: form.chapterSlug.trim() || null,
        }),
      });
      setForm(emptyForm());
      setMessage(adminSubjectSuccessMessage("Question added", subject, modeLabel));
      await reload();
    } catch (e) {
      setError(getClientErrorMessage(e, "Could not create question."));
    } finally {
      setMutating(false);
    }
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || locked) return;
    setMessage(null);
    setError(null);
    setMutating(true);
    const options: [string, string, string, string] = [
      editForm.opt0,
      editForm.opt1,
      editForm.opt2,
      editForm.opt3,
    ];
    try {
      await apiFetch(`/api/admin/practice-bank/${editing.id}`, {
        method: "PUT",
        body: JSON.stringify({
          subject,
          mode,
          prompt: editForm.prompt,
          options,
          correctIndex: editForm.correctIndex,
          explanation: editForm.explanation.trim() || null,
          topicId: editForm.topicId.trim() || null,
          chapterSlug: editForm.chapterSlug.trim() || null,
        }),
      });
      setEditing(null);
      setMessage(adminSubjectSuccessMessage("Question updated", subject));
      await reload();
    } catch (e) {
      setError(getClientErrorMessage(e, "Could not update question."));
    } finally {
      setMutating(false);
    }
  };

  const remove = async (r: Row) => {
    if (locked) return;
    if (!window.confirm(`Delete bank question #${r.id}?`)) return;
    setMessage(null);
    setError(null);
    setMutating(true);
    try {
      await apiFetch(
        `/api/admin/practice-bank/${r.id}?subject=${encodeURIComponent(subject)}&mode=${encodeURIComponent(mode)}`,
        { method: "DELETE" },
      );
      setMessage(adminSubjectSuccessMessage("Question deleted", subject));
      await reload();
    } catch (e) {
      setError(getClientErrorMessage(e, "Could not delete question."));
    } finally {
      setMutating(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <header className="mb-8 border-b border-zinc-200 pb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Topic & chapter practice bank</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Questions here power only{" "}
          <strong className="font-medium text-zinc-800">topic-wise</strong> and{" "}
          <strong className="font-medium text-zinc-800">chapter-wise</strong> timed practice. They are stored as{" "}
          <code className="rounded bg-zinc-100 px-1 text-xs">BankQuestion</code> rows and are{" "}
          <strong className="font-medium text-zinc-800">not</strong> mixed with the PYQ bank (
          <code className="rounded bg-zinc-100 px-1 text-xs">Question</code> table).
        </p>
        <p className="mt-2 text-sm text-zinc-500">
          Set <code className="text-xs">topicId</code> or <code className="text-xs">chapterSlug</code> to the{" "}
          <strong className="font-medium text-zinc-700">numeric id</strong> from Manage Topics / Manage Chapters so
          bank rows match user selections.
        </p>
      </header>

      {displayError ? <ErrorAlert message={displayError} className="mb-6" /> : null}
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
      <div className="mb-8">
        <label className="block text-xs font-medium uppercase tracking-wide text-zinc-500">Bank</label>
        <select
          className="mt-1 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2 disabled:opacity-50"
          value={mode}
          disabled={locked}
          onChange={(e) => setMode(e.target.value as PracticeBankAdminMode)}
        >
          <option value="topic-wise">Topic-wise</option>
          <option value="chapter-wise">Chapter-wise</option>
        </select>
      </div>

      <AdminCsvImportSection
        description={`Upload a CSV to bulk-add ${modeLabel.toLowerCase()} questions. Subject and bank mode default to your selections above; include subject/mode columns only to override per row. Use topic_id (topic-wise) or chapter_id (chapter-wise) from Manage Topics / Chapters.`}
        templateCsv={PRACTICE_BANK_CSV_TEMPLATE}
        templateFilename={`practice-bank-${mode}-template.csv`}
        importUrl="/api/admin/practice-bank/import"
        importBody={{ subject, mode }}
        onImported={() => void reload()}
      />

      <section className="mb-12 rounded-lg border border-zinc-200 bg-white p-5">
        <h2 className="text-lg font-medium text-zinc-900">Add question ({modeLabel})</h2>
        <form onSubmit={create} className="mt-4 space-y-3">
          <textarea
            required
            className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
            rows={3}
            placeholder="Question stem"
            value={form.prompt}
            onChange={(e) => setForm((f) => ({ ...f, prompt: e.target.value }))}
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
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm text-zinc-700">
              Correct option{" "}
              <select
                className="ml-1 rounded-md border border-zinc-200 px-2 py-1 text-sm"
                value={form.correctIndex}
                onChange={(e) =>
                  setForm((f) => ({ ...f, correctIndex: Number(e.target.value) as 0 | 1 | 2 | 3 }))
                }
              >
                {[0, 1, 2, 3].map((i) => (
                  <option key={i} value={i}>
                    {String.fromCharCode(65 + i)} (index {i})
                  </option>
                ))}
              </select>
            </label>
          </div>
          <textarea
            className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
            rows={2}
            placeholder="Explanation (optional)"
            value={form.explanation}
            onChange={(e) => setForm((f) => ({ ...f, explanation: e.target.value }))}
          />
          <div className="flex flex-wrap gap-3">
            <input
              className="min-w-[10rem] flex-1 rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
              placeholder="Optional lesson slug (topicId)"
              value={form.topicId}
              onChange={(e) => setForm((f) => ({ ...f, topicId: e.target.value }))}
            />
            <input
              className="min-w-[10rem] flex-1 rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
              placeholder="Optional chapter slug"
              value={form.chapterSlug}
              onChange={(e) => setForm((f) => ({ ...f, chapterSlug: e.target.value }))}
            />
          </div>
          <button
            type="submit"
            disabled={locked}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-40"
          >
            {mutating ? "Saving…" : "Add to bank"}
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-lg font-medium text-zinc-900">Existing questions</h2>
        {loading ? (
          <p className="mt-2 text-sm text-zinc-500">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">
            No {modeLabel.toLowerCase()} questions for {subjectTitle(subject)} yet. Add some above, or link from{" "}
            <Link href={`/learn/${subject}`} className="font-medium text-indigo-700 hover:underline">
              Learn
            </Link>{" "}
            after you create lesson slugs.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {rows.map((r) => (
              <li
                key={r.id}
                className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-800 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-zinc-900">{r.prompt}</p>
                    <ol className="mt-2 list-inside list-decimal text-zinc-600">
                      {r.options.map((o, i) => (
                        <li key={i} className={i === r.correctAnswer ? "font-semibold text-emerald-800" : ""}>
                          {o}
                        </li>
                      ))}
                    </ol>
                    <p className="mt-2 text-xs text-zinc-500">
                      id {r.id} · sort {r.sortOrder}
                      {r.topicId ? (
                        <>
                          {" "}
                          · topic <code className="rounded bg-zinc-100 px-1">{r.topicId}</code>
                        </>
                      ) : null}
                      {r.chapterSlug ? (
                        <>
                          {" "}
                          · chapter <code className="rounded bg-zinc-100 px-1">{r.chapterSlug}</code>
                        </>
                      ) : null}
                    </p>
                    {r.explanation ? (
                      <p className="mt-2 text-xs text-zinc-600">{r.explanation}</p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      className="rounded-md border border-zinc-200 px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-50"
                      onClick={() => {
                        setEditing(r);
                        setEditForm(rowToEditForm(r));
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="rounded-md border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                      onClick={() => void remove(r)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {editing ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 p-4 sm:items-center">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 shadow-lg">
            <h3 className="text-lg font-medium text-zinc-900">Edit question #{editing.id}</h3>
            <form className="mt-4 space-y-3" onSubmit={saveEdit}>
              <textarea
                required
                className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                rows={3}
                value={editForm.prompt}
                onChange={(e) => setEditForm((f) => ({ ...f, prompt: e.target.value }))}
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
              <label className="block text-sm text-zinc-700">
                Correct
                <select
                  className="ml-2 rounded-md border border-zinc-200 px-2 py-1 text-sm"
                  value={editForm.correctIndex}
                  onChange={(e) =>
                    setEditForm((f) => ({
                      ...f,
                      correctIndex: Number(e.target.value) as 0 | 1 | 2 | 3,
                    }))
                  }
                >
                  {[0, 1, 2, 3].map((i) => (
                    <option key={i} value={i}>
                      {String.fromCharCode(65 + i)}
                    </option>
                  ))}
                </select>
              </label>
              <textarea
                className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                rows={2}
                placeholder="Explanation"
                value={editForm.explanation}
                onChange={(e) => setEditForm((f) => ({ ...f, explanation: e.target.value }))}
              />
              <input
                className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                placeholder="Lesson slug (topicId)"
                value={editForm.topicId}
                onChange={(e) => setEditForm((f) => ({ ...f, topicId: e.target.value }))}
              />
              <input
                className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
                placeholder="Chapter slug"
                value={editForm.chapterSlug}
                onChange={(e) => setEditForm((f) => ({ ...f, chapterSlug: e.target.value }))}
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
  );
}
