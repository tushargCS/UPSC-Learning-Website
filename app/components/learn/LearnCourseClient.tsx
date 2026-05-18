"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, startTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { subjectTitle } from "@/lib/practiceTypes";
import { apiFetch, getClientErrorMessage } from "@/lib/apiClient";
import type { LearnChapter } from "@/lib/learnCurriculum";
import { findLessonInChapters, firstLessonInChapters } from "@/lib/learnCurriculum";
import {
  defaultProgressMap,
  getUserProgress,
  updateTopicProgress,
} from "@/lib/topicProgress";
import { withAuthQuery } from "@/lib/safeReturnUrl";
import { AuthBackButton } from "@/app/components/auth/AuthBackButton";
import { AuthPromptPanel } from "@/app/components/auth/AuthPromptPanel";
import { LearnSidebar, LearnSidebarMobileToggle } from "@/app/components/learn/learn-ui/LearnSidebar";
import { TopicBookmarkButton } from "@/app/components/learn/learn-ui/TopicBookmarkButton";
import type { TopicProgressStatus } from "@/lib/topicProgressStatus";

const LearnLectureSection = dynamic(
  () =>
    import("@/app/components/learn/LearnLectureSection").then((m) => ({
      default: m.LearnLectureSection,
    })),
  {
    loading: () => (
      <div className="mt-8 space-y-4">
        <div className="aspect-video w-full animate-pulse rounded-xl bg-slate-100" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
        <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
      </div>
    ),
    ssr: false,
  },
);

type Props = {
  subject: PracticeSubjectSlug;
  /** Server-loaded curriculum — avoids a client round-trip after navigation. */
  initialChapters: LearnChapter[];
};

type LoadState = "loading" | "ready" | "error";

const expandedStorageKey = (subject: PracticeSubjectSlug) =>
  `learn-expanded-chapters-${subject}`;

const sidebarCollapsedKey = "learn-sidebar-collapsed-desktop";

function readExpandedChapterIds(
  subject: PracticeSubjectSlug,
  chapters: LearnChapter[],
): Set<string> {
  if (typeof window === "undefined") return new Set(chapters.map((c) => c.id));
  try {
    const raw = localStorage.getItem(expandedStorageKey(subject));
    const arr = raw ? (JSON.parse(raw) as unknown) : null;
    const ids = Array.isArray(arr) ? arr.filter((x): x is string => typeof x === "string") : [];
    if (ids.length === 0) return new Set(chapters.map((c) => c.id));
    return new Set(ids.filter((id) => chapters.some((c) => c.id === id)));
  } catch {
    return new Set(chapters.map((c) => c.id));
  }
}

function readSidebarCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(sidebarCollapsedKey) === "1";
  } catch {
    return false;
  }
}

function writeSidebarCollapsed(collapsed: boolean) {
  try {
    localStorage.setItem(sidebarCollapsedKey, collapsed ? "1" : "0");
  } catch {
    /* ignore */
  }
}

export function LearnCourseClient({ subject, initialChapters }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { status } = useSession();
  const lessonParam = searchParams.get("lesson");

  const returnToAfterLogin = useMemo(() => {
    const q = searchParams.toString();
    return q ? `${pathname}?${q}` : pathname;
  }, [pathname, searchParams]);

  const isAuthed = status === "authenticated";
  const progressEnabled = isAuthed;

  const loginHref = useMemo(
    () => withAuthQuery("/login", returnToAfterLogin),
    [returnToAfterLogin],
  );

  const hasInitial = initialChapters.length > 0;
  const [chapters, setChapters] = useState<LearnChapter[]>(initialChapters);
  const [loadState, setLoadState] = useState<LoadState>(
    hasInitial ? "ready" : "loading",
  );
  const [loadError, setLoadError] = useState<string | null>(
    !hasInitial ? null : null,
  );

  const [expandedChapterIds, setExpandedChapterIds] = useState<Set<string>>(new Set());
  const [sidebarMobileOpen, setSidebarMobileOpen] = useState(false);
  const [sidebarCollapsedDesktop, setSidebarCollapsedDesktop] = useState(false);

  const [progressByTopic, setProgressByTopic] = useState<Record<string, TopicProgressStatus>>({});
  const [progressReady, setProgressReady] = useState(false);

  const topicBtnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const mainScrollRef = useRef<HTMLDivElement>(null);
  const scrollCompleteSent = useRef<string | null>(null);

  useEffect(() => {
    setSidebarCollapsedDesktop(readSidebarCollapsed());
  }, []);

  useEffect(() => {
    if (initialChapters.length > 0) {
      setChapters(initialChapters);
      setExpandedChapterIds(readExpandedChapterIds(subject, initialChapters));
      setLoadState("ready");
      setLoadError(null);
      return;
    }

    let cancelled = false;
    setLoadState("loading");
    setLoadError(null);
    setChapters([]);
    setProgressReady(false);

    void (async () => {
      try {
        const payload = await apiFetch<{ chapters?: LearnChapter[] }>(
          `/api/learn?subject=${encodeURIComponent(subject)}`,
        );
        if (cancelled) return;
        const list = payload.chapters ?? [];
        if (list.length === 0) {
          setLoadError("No course content returned. Run database seed.");
          setLoadState("error");
          return;
        }
        setChapters(list);
        setExpandedChapterIds(readExpandedChapterIds(subject, list));
        setLoadState("ready");
      } catch (e) {
        if (!cancelled) {
          setLoadError(
            getClientErrorMessage(
              e,
              "Could not reach the server. Check that `npm run dev` is running.",
            ),
          );
          setLoadState("error");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [subject, initialChapters]);

  useEffect(() => {
    if (chapters.length === 0) return;
    try {
      localStorage.setItem(expandedStorageKey(subject), JSON.stringify([...expandedChapterIds]));
    } catch {
      /* ignore */
    }
  }, [expandedChapterIds, chapters.length, subject]);

  useEffect(() => {
    if (loadState !== "ready" || chapters.length === 0) return;
    if (!isAuthed) {
      setProgressByTopic(defaultProgressMap(chapters));
      setProgressReady(true);
      return;
    }
    let cancelled = false;
    setProgressReady(false);
    const loadProgress = () => {
      void (async () => {
        const map = await getUserProgress(subject, chapters, true);
        if (cancelled) return;
        setProgressByTopic(map);
        setProgressReady(true);
      })();
    };
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(loadProgress, { timeout: 1500 });
      return () => {
        cancelled = true;
        cancelIdleCallback(id);
      };
    }
    const t = window.setTimeout(loadProgress, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [loadState, chapters, subject, isAuthed, status]);

  const active = useMemo(() => {
    const fromUrl = findLessonInChapters(chapters, lessonParam);
    if (fromUrl) return fromUrl;
    return firstLessonInChapters(chapters);
  }, [chapters, lessonParam]);

  useEffect(() => {
    if (loadState !== "ready") return;
    const first = firstLessonInChapters(chapters);
    if (!lessonParam && first) {
      startTransition(() => {
        router.replace(`/learn/${subject}?lesson=${encodeURIComponent(first.lesson.id)}`, {
          scroll: false,
        });
      });
    }
  }, [subject, lessonParam, router, chapters, loadState]);

  useEffect(() => {
    if (!active?.chapter.id) return;
    setExpandedChapterIds((prev) => {
      if (prev.has(active.chapter.id)) return prev;
      const next = new Set(prev);
      next.add(active.chapter.id);
      return next;
    });
  }, [active?.chapter.id]);

  useEffect(() => {
    if (!isAuthed) return;
    if (!progressReady || loadState !== "ready" || !lessonParam) return;
    setProgressByTopic((prev) => {
      const st = prev[lessonParam];
      if (st === "completed" || st === "in_progress") return prev;
      if (st === "not_started") {
        void updateTopicProgress(subject, lessonParam, "in_progress", true);
        return { ...prev, [lessonParam]: "in_progress" };
      }
      return prev;
    });
  }, [progressReady, lessonParam, loadState, subject, isAuthed]);

  useEffect(() => {
    scrollCompleteSent.current = null;
    const el = mainScrollRef.current;
    if (el) el.scrollTo({ top: 0 });
  }, [active?.lesson.id]);

  useEffect(() => {
    if (!isAuthed) return;
    const el = mainScrollRef.current;
    if (!el || !active) return;
    const onScroll = () => {
      if (scrollCompleteSent.current === active.lesson.id) return;
      const near = el.scrollTop + el.clientHeight >= el.scrollHeight - 80;
      if (near) {
        scrollCompleteSent.current = active.lesson.id;
        setProgressByTopic((prev) => {
          if (prev[active.lesson.id] === "completed") return prev;
          void updateTopicProgress(subject, active.lesson.id, "completed", true);
          return { ...prev, [active.lesson.id]: "completed" };
        });
      }
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => el.removeEventListener("scroll", onScroll);
  }, [active, subject, isAuthed]);

  useEffect(() => {
    const id = active?.lesson.id;
    if (!id) return;
    const t = window.setTimeout(() => {
      topicBtnRefs.current.get(id)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, 120);
    return () => window.clearTimeout(t);
  }, [active?.lesson.id, sidebarMobileOpen, sidebarCollapsedDesktop]);

  const registerTopicRef = useCallback((topicId: string, el: HTMLButtonElement | null) => {
    if (el) topicBtnRefs.current.set(topicId, el);
    else topicBtnRefs.current.delete(topicId);
  }, []);

  const selectTopic = useCallback(
    (id: string) => {
      router.push(`/learn/${subject}?lesson=${encodeURIComponent(id)}`, { scroll: false });
      setSidebarMobileOpen(false);
    },
    [router, subject],
  );

  const toggleChapter = useCallback((chapterId: string) => {
    setExpandedChapterIds((prev) => {
      const next = new Set(prev);
      if (next.has(chapterId)) next.delete(chapterId);
      else next.add(chapterId);
      return next;
    });
  }, []);

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsedDesktop((prev) => {
      const next = !prev;
      writeSidebarCollapsed(next);
      return next;
    });
  }, []);

  const subjectLabel = subjectTitle(subject);
  const learnHeaderTitle = `LEARN ${subjectLabel.toUpperCase()}`;

  const sidebarProps = {
    subjectTitle: `${subjectLabel} — UPSC`,
    chapters,
    progress: progressByTopic,
    expandedChapterIds,
    onToggleChapter: toggleChapter,
    activeTopicId: active?.lesson.id ?? null,
    onSelectTopic: selectTopic,
    onToggleCollapsed: toggleSidebarCollapsed,
    registerTopicRef,
    progressEnabled,
    loginHref,
  };

  if (loadState === "loading") {
    return (
      <div className="flex min-h-[50vh] flex-1 items-center justify-center bg-slate-100 text-sm text-slate-600">
        Loading course…
      </div>
    );
  }

  if (loadState === "error") {
    return (
      <div className="flex min-h-[50vh] flex-1 flex-col items-center justify-center gap-3 bg-slate-100 px-4 text-center">
        <p className="text-sm text-slate-700">{loadError ?? "Something went wrong."}</p>
        <AuthBackButton href="/" label="Back to dashboard" />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/90 px-3 py-3 shadow-sm backdrop-blur-md md:px-5">
        <div className="relative flex min-h-10 items-center justify-center">
          <div className="absolute left-0 flex items-center gap-1">
            <AuthBackButton href="/" fallbackHref="/" label="Back" />
            <LearnSidebarMobileToggle onOpen={() => setSidebarMobileOpen(true)} />
          </div>
          <p className="max-w-[min(100%,14rem)] truncate px-20 text-center text-sm font-semibold uppercase tracking-wide text-slate-900 sm:max-w-none sm:text-base">
            {learnHeaderTitle}
          </p>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 flex-row">
        {sidebarMobileOpen ? (
          <button
            type="button"
            className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-[1px] transition-opacity duration-200 md:hidden"
            aria-label="Close course outline"
            onClick={() => setSidebarMobileOpen(false)}
          />
        ) : null}

        <aside
          className={`fixed inset-y-0 left-0 z-50 w-[min(100%,18rem)] max-w-full transform border-r border-slate-200/90 bg-white shadow-xl transition-transform duration-300 ease-out md:static md:z-0 md:h-auto md:max-h-[calc(100vh-7rem)] md:translate-x-0 md:border-r md:border-slate-200/90 md:bg-white md:shadow-none ${
            sidebarMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
          }`}
        >
          <LearnSidebar
            {...sidebarProps}
            collapsed={sidebarMobileOpen ? false : sidebarCollapsedDesktop}
          />
        </aside>

        <div
          ref={mainScrollRef}
          className="relative min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain pb-8 md:max-h-[calc(100vh-7rem)]"
        >
          {!active ? (
            <p className="p-6 text-sm text-slate-600">No topics in this subject.</p>
          ) : (
            <>
              <div className="mx-auto max-w-3xl px-4 py-6 md:px-8 md:py-10">
                <div className="relative">
                  <article
                    inert={!isAuthed}
                    className={`rounded-2xl border border-slate-200/90 bg-white p-6 shadow-md md:p-10 ${
                      !isAuthed
                        ? "pointer-events-none select-none blur-md transition-[filter] duration-300"
                        : ""
                    }`}
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                          {active.chapter.title}
                        </p>
                        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                          {active.lesson.title}
                        </h1>
                        <p className="mt-3 text-base leading-relaxed text-slate-600">
                          {active.lesson.headline}
                        </p>
                      </div>
                      <TopicBookmarkButton
                        storageKey={`learn-bookmark-${subject}-${active.lesson.id}`}
                      />
                    </div>

                    <LearnLectureSection
                      subject={subject}
                      lesson={active.lesson}
                      isAuthed={isAuthed}
                      loginHref={loginHref}
                    />

                  </article>

                  {!isAuthed ? (
                    <div className="absolute inset-0 z-20 flex items-start justify-center overflow-y-auto rounded-2xl pt-6 md:items-center md:pt-0">
                      <div
                        className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-b from-slate-900/10 via-slate-900/20 to-slate-900/35"
                        aria-hidden
                      />
                      <div className="pointer-events-auto relative mx-4 mt-2 w-full max-w-md pb-10 md:mt-0">
                        <div className="rounded-2xl border border-white/40 bg-white/95 p-1 shadow-2xl backdrop-blur-md">
                          <AuthPromptPanel intent="content" returnTo={returnToAfterLogin} />
                        </div>
                        <p className="mt-4 flex justify-center">
                          <AuthBackButton href="/" label="Back to home" />
                        </p>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

    </div>
  );
}
