import "server-only";
import { prisma } from "@/db/prisma";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import type { PracticeScopeRow } from "@/lib/practiceScopeTypes";
import { ensureSubjectsSeeded, practiceSlugToSubjectId } from "@/services/subjectSeed";

export async function listPracticeTopics(subject: PracticeSubjectSlug): Promise<PracticeScopeRow[]> {
  await ensureSubjectsSeeded();
  const subjectId = practiceSlugToSubjectId(subject);
  if (!subjectId) return [];
  const rows = await prisma.practiceTopic.findMany({
    where: { subjectId },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return rows.map((r) => ({ id: r.id, name: r.name, sortOrder: r.sortOrder }));
}

export async function listPracticeChapters(subject: PracticeSubjectSlug): Promise<PracticeScopeRow[]> {
  await ensureSubjectsSeeded();
  const subjectId = practiceSlugToSubjectId(subject);
  if (!subjectId) return [];
  const rows = await prisma.practiceChapter.findMany({
    where: { subjectId },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return rows.map((r) => ({ id: r.id, name: r.name, sortOrder: r.sortOrder }));
}

export async function resolveTopicSelections(
  subject: PracticeSubjectSlug,
  selections: string[],
): Promise<{ ids: number[]; names: string[] }> {
  const topics = await listPracticeTopics(subject);
  const byName = new Map(topics.map((t) => [t.name.toLowerCase(), t]));
  const ids: number[] = [];
  const names: string[] = [];
  for (const raw of selections) {
    const key = raw.trim().toLowerCase();
    if (!key) continue;
    const row = byName.get(key);
    if (row) {
      ids.push(row.id);
      names.push(row.name);
    } else {
      names.push(raw.trim());
    }
  }
  return { ids: [...new Set(ids)], names: [...new Set(names)] };
}

export async function resolveChapterSelections(
  subject: PracticeSubjectSlug,
  selections: string[],
): Promise<{ ids: number[]; names: string[] }> {
  const chapters = await listPracticeChapters(subject);
  const byName = new Map(chapters.map((c) => [c.name.toLowerCase(), c]));
  const ids: number[] = [];
  const names: string[] = [];
  for (const raw of selections) {
    const key = raw.trim().toLowerCase();
    if (!key) continue;
    const row = byName.get(key);
    if (row) {
      ids.push(row.id);
      names.push(row.name);
    } else {
      names.push(raw.trim());
    }
  }
  return { ids: [...new Set(ids)], names: [...new Set(names)] };
}

export async function createPracticeTopic(
  subject: PracticeSubjectSlug,
  name: string,
  sortOrder: number,
): Promise<PracticeScopeRow> {
  await ensureSubjectsSeeded();
  const subjectId = practiceSlugToSubjectId(subject);
  if (!subjectId) throw new Error("INVALID_SUBJECT");
  const row = await prisma.practiceTopic.create({
    data: { subjectId, name: name.trim(), sortOrder },
  });
  return { id: row.id, name: row.name, sortOrder: row.sortOrder };
}

export async function updatePracticeTopic(
  id: number,
  data: { name?: string; sortOrder?: number },
): Promise<PracticeScopeRow> {
  const row = await prisma.practiceTopic.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name.trim() } : {}),
      ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
    },
  });
  return { id: row.id, name: row.name, sortOrder: row.sortOrder };
}

export async function deletePracticeTopic(id: number): Promise<void> {
  await prisma.practiceTopic.delete({ where: { id } });
}

export async function createPracticeChapter(
  subject: PracticeSubjectSlug,
  name: string,
  sortOrder: number,
): Promise<PracticeScopeRow> {
  await ensureSubjectsSeeded();
  const subjectId = practiceSlugToSubjectId(subject);
  if (!subjectId) throw new Error("INVALID_SUBJECT");
  const row = await prisma.practiceChapter.create({
    data: { subjectId, name: name.trim(), sortOrder },
  });
  return { id: row.id, name: row.name, sortOrder: row.sortOrder };
}

export async function updatePracticeChapter(
  id: number,
  data: { name?: string; sortOrder?: number },
): Promise<PracticeScopeRow> {
  const row = await prisma.practiceChapter.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name.trim() } : {}),
      ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
    },
  });
  return { id: row.id, name: row.name, sortOrder: row.sortOrder };
}

export async function deletePracticeChapter(id: number): Promise<void> {
  await prisma.practiceChapter.delete({ where: { id } });
}
