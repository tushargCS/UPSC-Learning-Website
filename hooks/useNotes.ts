"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchWithTimeout } from "@/lib/fetchWithTimeout";
import { debounce } from "@/lib/debounce";
import type { LectureNote } from "@/lib/noteTypes";
import { NOTE_TIMESTAMP_EPSILON } from "@/lib/noteTypes";

type UseNotesOptions = {
  courseId: string;
  lectureId: string;
  enabled: boolean;
};

type UseNotesResult = {
  notes: LectureNote[];
  loading: boolean;
  error: string | null;
  saving: boolean;
  createNote: (timestamp: number, content: string) => Promise<LectureNote | null>;
  deleteNote: (id: string) => Promise<boolean>;
  refresh: () => void;
  hasNoteNear: (timestamp: number) => boolean;
};

export function useNotes({ courseId, lectureId, enabled }: UseNotesOptions): UseNotesResult {
  const [notes, setNotes] = useState<LectureNote[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const notesRef = useRef(notes);
  notesRef.current = notes;

  const fetchNotes = useCallback(async () => {
    if (!enabled || !lectureId || !courseId) {
      setNotes([]);
      setLoading(false);
      setError(null);
      return;
    }

    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        lectureId,
        courseId,
      });
      const res = await fetchWithTimeout(`/api/notes?${params}`, { signal: ctrl.signal });
      const payload = (await res.json().catch(() => ({}))) as {
        notes?: LectureNote[];
        error?: string;
      };
      if (ctrl.signal.aborted) return;
      if (!res.ok) {
        setError(payload.error ?? "Could not load notes.");
        setNotes([]);
        return;
      }
      setNotes(payload.notes ?? []);
    } catch (e) {
      if (ctrl.signal.aborted) return;
      setError(e instanceof Error && e.name === "AbortError" ? null : "Could not load notes.");
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }, [courseId, lectureId, enabled]);

  const debouncedFetch = useMemo(
    () =>
      debounce(() => {
        void fetchNotes();
      }, 400),
    [fetchNotes],
  );

  useEffect(() => {
    void fetchNotes();
    return () => {
      abortRef.current?.abort();
      debouncedFetch.cancel();
    };
  }, [fetchNotes, debouncedFetch]);

  const hasNoteNear = useCallback((timestamp: number) => {
    return notesRef.current.some(
      (n) => Math.abs(n.timestamp - timestamp) <= NOTE_TIMESTAMP_EPSILON,
    );
  }, []);

  const createNote = useCallback(
    async (timestamp: number, content: string): Promise<LectureNote | null> => {
      if (!enabled) return null;
      const trimmed = content.trim();
      if (!trimmed) return null;

      if (hasNoteNear(timestamp)) {
        setError("A note already exists at this timestamp.");
        return null;
      }

      const optimisticId = `optimistic-${Date.now()}`;
      const optimistic: LectureNote = {
        id: optimisticId,
        userId: "",
        courseId,
        lectureId,
        timestamp,
        content: trimmed,
        createdAt: new Date().toISOString(),
      };

      setSaving(true);
      setError(null);
      setNotes((prev) => [...prev, optimistic].sort((a, b) => a.timestamp - b.timestamp));

      try {
        const res = await fetchWithTimeout("/api/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ courseId, lectureId, timestamp, content: trimmed }),
        });
        const payload = (await res.json().catch(() => ({}))) as {
          note?: LectureNote;
          error?: string;
        };

        if (!res.ok) {
          setNotes((prev) => prev.filter((n) => n.id !== optimisticId));
          setError(payload.error ?? "Could not save note.");
          return null;
        }

        const saved = payload.note;
        if (!saved) {
          setNotes((prev) => prev.filter((n) => n.id !== optimisticId));
          setError("Could not save note.");
          debouncedFetch();
          return null;
        }

        setNotes((prev) =>
          prev
            .map((n) => (n.id === optimisticId ? saved : n))
            .sort((a, b) => a.timestamp - b.timestamp),
        );
        return saved;
      } catch {
        setNotes((prev) => prev.filter((n) => n.id !== optimisticId));
        setError("Could not save note.");
        return null;
      } finally {
        setSaving(false);
      }
    },
    [courseId, lectureId, enabled, hasNoteNear, debouncedFetch],
  );

  const deleteNote = useCallback(
    async (id: string): Promise<boolean> => {
      if (!enabled || id.startsWith("optimistic-")) return false;

      const previous = notesRef.current;
      setNotes((prev) => prev.filter((n) => n.id !== id));
      setError(null);

      try {
        const res = await fetchWithTimeout(`/api/notes/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          setNotes(previous);
          const payload = (await res.json().catch(() => ({}))) as { error?: string };
          setError(payload.error ?? "Could not delete note.");
          return false;
        }
        return true;
      } catch {
        setNotes(previous);
        setError("Could not delete note.");
        return false;
      }
    },
    [enabled],
  );

  return {
    notes,
    loading,
    error,
    saving,
    createNote,
    deleteNote,
    refresh: fetchNotes,
    hasNoteNear,
  };
}
