"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { PracticeScopeRow } from "@/lib/practiceScopeTypes";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { subjectTitle } from "@/lib/practiceTypes";
import { adminSubjectSuccessMessage } from "@/lib/adminSuccessMessage";
import { AdminSubjectControls } from "@/app/admin/AdminSubjectControls";
import { ErrorAlert } from "@/app/components/ui/ErrorAlert";
import { apiFetch, getClientErrorMessage } from "@/lib/apiClient";
import { useAdminInteractionLock } from "@/hooks/useAdminInteractionLock";
import { useAdminSubject } from "@/hooks/useAdminSubject";
import { useSubjectScopedFetch } from "@/hooks/useSubjectScopedFetch";

type ScopeKind = "topics" | "chapters";

type Props = {
  kind: ScopeKind;
};

const config = {
  topics: {
    title: "Manage Topics",
    subtitle: "Topic-wise practice uses these labels. Bank rows should use topic id as topicId.",
    apiPath: "/api/admin/practice-topics",
    itemLabel: "topic",
  },
  chapters: {
    title: "Manage Chapters",
    subtitle: "Chapter-wise practice uses these labels. Bank rows should use chapter id as chapterSlug.",
    apiPath: "/api/admin/practice-chapters",
    itemLabel: "chapter",
  },
} as const;

const EMPTY_ROWS: PracticeScopeRow[] = [];

export function AdminPracticeScopePanel({ kind }: Props) {
  const cfg = config[kind];
  const { subject, setSubject } = useAdminSubject();
  const listKey = kind === "topics" ? "topics" : "chapters";

  const fetchRows = useCallback(
    async (activeSubject: PracticeSubjectSlug, signal: AbortSignal) => {
      const data = await apiFetch<Record<string, PracticeScopeRow[]>>(
        `${cfg.apiPath}?subject=${encodeURIComponent(activeSubject)}`,
        { signal },
      );
      return data[listKey] ?? [];
    },
    [cfg.apiPath, listKey],
  );

  const {
    data: rows,
    loading,
    error: loadError,
    reload,
    clearError: clearLoadError,
  } = useSubjectScopedFetch(subject, EMPTY_ROWS, fetchRows);

  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [mutating, setMutating] = useState(false);
  const locked = useAdminInteractionLock(loading, mutating);
  const [name, setName] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [editing, setEditing] = useState<PracticeScopeRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editSort, setEditSort] = useState(0);

  useEffect(() => {
    setEditing(null);
    setName("");
    setMessage(null);
    setError(null);
    clearLoadError();
  }, [subject, clearLoadError]);

  const nextSort = useMemo(() => {
    if (rows.length === 0) return 0;
    return Math.max(...rows.map((r) => r.sortOrder)) + 1;
  }, [rows]);

  useEffect(() => {
    setSortOrder(nextSort);
  }, [nextSort, subject]);

  const displayError = error ?? loadError;

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (locked) return;
    setMessage(null);
    setError(null);
    setMutating(true);
    try {
      await apiFetch(cfg.apiPath, {
        method: "POST",
        body: JSON.stringify({ subject, name, sortOrder }),
      });
      setName("");
      setMessage(adminSubjectSuccessMessage(`${cfg.itemLabel} added`, subject));
      await reload();
    } catch (e) {
      setError(getClientErrorMessage(e, `Could not create ${cfg.itemLabel}.`));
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
    try {
      await apiFetch(`${cfg.apiPath}/${editing.id}`, {
        method: "PUT",
        body: JSON.stringify({ subject, name: editName, sortOrder: editSort }),
      });
      setEditing(null);
      setMessage(adminSubjectSuccessMessage(`${cfg.itemLabel} updated`, subject));
      await reload();
    } catch (e) {
      setError(getClientErrorMessage(e, `Could not update ${cfg.itemLabel}.`));
    } finally {
      setMutating(false);
    }
  };

  const remove = async (row: PracticeScopeRow) => {
    if (locked) return;
    if (!window.confirm(`Delete ${cfg.itemLabel} “${row.name}”?`)) return;
    setMessage(null);
    setError(null);
    setMutating(true);
    try {
      await apiFetch(
        `${cfg.apiPath}/${row.id}?subject=${encodeURIComponent(subject)}`,
        { method: "DELETE" },
      );
      setMessage(adminSubjectSuccessMessage(`${cfg.itemLabel} deleted`, subject));
      await reload();
    } catch (e) {
      setError(getClientErrorMessage(e, `Could not delete ${cfg.itemLabel}.`));
    } finally {
      setMutating(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <header className="mb-8 border-b border-zinc-200 pb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">{cfg.title}</h1>
        <p className="mt-1 text-sm text-zinc-500">{cfg.subtitle}</p>
      </header>

      {displayError ? <ErrorAlert message={displayError} className="mb-4" /> : null}
      {message ? (
        <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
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

      {loading ? (
        <p className="text-sm text-zinc-500">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-200 bg-white px-4 py-8 text-center text-sm text-zinc-500">
          No {kind} for {subjectTitle(subject)} yet. Add one below.
        </p>
      ) : (
        <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 bg-white">
          {rows.map((r) => (
            <li
              key={r.id}
              className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="font-medium text-zinc-900">{r.name}</div>
                <div className="text-xs text-zinc-500">
                  {subjectTitle(subject)} · id{" "}
                  <code className="rounded bg-zinc-100 px-1">{r.id}</code> · sort {r.sortOrder}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="rounded-md border border-zinc-200 px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
                  disabled={locked}
                  onClick={() => {
                    setEditing(r);
                    setEditName(r.name);
                    setEditSort(r.sortOrder);
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="rounded-md border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50 disabled:opacity-50"
                  disabled={locked}
                  onClick={() => void remove(r)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={create} className="mt-8 space-y-3 rounded-lg border border-zinc-200 bg-white p-4">
        <h3 className="text-sm font-medium text-zinc-800">
          Add {cfg.itemLabel} for {subjectTitle(subject)}
        </h3>
        <input
          required
          className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
          placeholder="Name (e.g. Fundamental Rights)"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          type="number"
          className="w-28 rounded-md border border-zinc-200 px-3 py-2 text-sm outline-none ring-zinc-400 focus:ring-2"
          value={sortOrder}
          onChange={(e) => setSortOrder(Number(e.target.value))}
        />
        <button
          type="submit"
          disabled={locked}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-40"
        >
          {mutating ? "Saving…" : "Add"}
        </button>
      </form>

      {editing && !loading ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-lg">
            <h3 className="text-lg font-medium text-zinc-900">Edit {cfg.itemLabel}</h3>
            <form className="mt-4 space-y-3" onSubmit={saveEdit}>
              <input
                required
                className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
              <input
                type="number"
                className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm"
                value={editSort}
                onChange={(e) => setEditSort(Number(e.target.value))}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  className="rounded-md border border-zinc-200 px-3 py-2 text-sm"
                  onClick={() => setEditing(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white"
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
