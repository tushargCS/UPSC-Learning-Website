import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import type { LearnChapter } from "@/lib/learnCurriculum";
import { flattenLessonsIn } from "@/lib/learnCurriculum";
import { fetchWithTimeout } from "@/lib/fetchWithTimeout";
import type { TopicProgressStatus } from "@/lib/topicProgressStatus";

export type { TopicProgressStatus };

export function defaultProgressMap(chapters: LearnChapter[]): Record<string, TopicProgressStatus> {
  const m: Record<string, TopicProgressStatus> = {};
  for (const l of flattenLessonsIn(chapters)) {
    m[l.id] = "not_started";
  }
  return m;
}

export function mergeProgress(
  base: Record<string, TopicProgressStatus>,
  overlay: Record<string, TopicProgressStatus>,
): Record<string, TopicProgressStatus> {
  return { ...base, ...overlay };
}

/**
 * Load topic progress from the API only when authenticated.
 * Guests always receive a neutral map (all `not_started`) — no localStorage and no fake progress.
 */
export async function getUserProgress(
  subject: PracticeSubjectSlug,
  chapters: LearnChapter[],
  isAuthed: boolean,
): Promise<Record<string, TopicProgressStatus>> {
  const base = defaultProgressMap(chapters);
  if (!isAuthed) {
    return base;
  }
  try {
    const res = await fetchWithTimeout(
      `/api/learn/progress?subject=${encodeURIComponent(subject)}`,
    );
    if (!res.ok) {
      return base;
    }
    const payload = (await res.json().catch(() => ({}))) as {
      progress?: Record<string, string>;
    };
    const raw = payload.progress ?? {};
    const overlay: Record<string, TopicProgressStatus> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (v === "not_started" || v === "in_progress" || v === "completed") {
        overlay[k] = v;
      }
    }
    return mergeProgress(base, overlay);
  } catch {
    return base;
  }
}

/**
 * Persist topic progress via API only when authenticated. No-op for guests.
 */
export async function updateTopicProgress(
  subject: PracticeSubjectSlug,
  topicId: string,
  status: TopicProgressStatus,
  isAuthed: boolean,
): Promise<void> {
  if (!isAuthed) {
    return;
  }
  try {
    await fetchWithTimeout(`/api/learn/progress`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, topicId, status }),
    });
  } catch {
    /* non-blocking; UI already optimistic */
  }
}

export function chapterProgressPercent(
  chapter: LearnChapter,
  progress: Record<string, TopicProgressStatus>,
): number {
  const topics = chapter.lessons;
  if (topics.length === 0) return 0;
  const done = topics.filter((t) => progress[t.id] === "completed").length;
  return Math.round((done / topics.length) * 100);
}
