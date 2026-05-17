import "server-only";
import { prisma } from "@/db/prisma";

const SUBJECT_ROWS = [
  { id: 1, name: "Polity" },
  { id: 2, name: "History" },
  { id: 3, name: "Economy" },
] as const;

export async function ensureSubjectsSeeded(): Promise<void> {
  for (const row of SUBJECT_ROWS) {
    await prisma.subject.upsert({
      where: { id: row.id },
      create: { id: row.id, name: row.name },
      update: {},
    });
  }
}

export function subjectNameToId(name: string): number | null {
  const row = SUBJECT_ROWS.find((s) => s.name === name);
  return row?.id ?? null;
}

/** Map URL slug (`polity`) to fixed Subject.id */
export function practiceSlugToSubjectId(slug: string): number | null {
  const key = slug.trim().toLowerCase();
  const row = SUBJECT_ROWS.find((s) => s.name.toLowerCase() === key);
  return row?.id ?? null;
}
