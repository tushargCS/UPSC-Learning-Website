import { prisma } from "@/db/prisma";
import { NOTE_CONTENT_MAX, NOTE_TIMESTAMP_EPSILON } from "@/lib/noteTypes";

export type NoteRow = {
  id: string;
  userId: string;
  courseId: string;
  lectureId: string;
  timestamp: number;
  content: string;
  createdAt: Date;
};

function clampContent(content: string): string {
  return content.trim().slice(0, NOTE_CONTENT_MAX);
}

export async function listNotesForLecture(
  userId: string,
  courseId: string,
  lectureId: string,
): Promise<NoteRow[]> {
  const rows = await prisma.note.findMany({
    where: { userId, courseId, lectureId },
    orderBy: [{ timestamp: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((r) => ({
    ...r,
    timestamp: r.timestamp,
  }));
}

export async function findNoteNearTimestamp(
  userId: string,
  lectureId: string,
  timestamp: number,
): Promise<NoteRow | null> {
  const rows = await prisma.note.findMany({
    where: {
      userId,
      lectureId,
      timestamp: {
        gte: timestamp - NOTE_TIMESTAMP_EPSILON,
        lte: timestamp + NOTE_TIMESTAMP_EPSILON,
      },
    },
    take: 1,
  });
  return rows[0] ?? null;
}

export async function createNote(input: {
  userId: string;
  courseId: string;
  lectureId: string;
  timestamp: number;
  content: string;
}): Promise<NoteRow> {
  const content = clampContent(input.content);
  if (!content) {
    throw new Error("EMPTY_CONTENT");
  }

  const existing = await findNoteNearTimestamp(
    input.userId,
    input.lectureId,
    input.timestamp,
  );
  if (existing) {
    throw new Error("DUPLICATE_TIMESTAMP");
  }

  const row = await prisma.note.create({
    data: {
      userId: input.userId,
      courseId: input.courseId,
      lectureId: input.lectureId,
      timestamp: input.timestamp,
      content,
    },
  });
  return row;
}

export async function deleteNoteForUser(noteId: string, userId: string): Promise<boolean> {
  const result = await prisma.note.deleteMany({
    where: { id: noteId, userId },
  });
  return result.count > 0;
}
