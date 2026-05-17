export type LectureNote = {
  id: string;
  userId: string;
  courseId: string;
  lectureId: string;
  timestamp: number;
  content: string;
  createdAt: string;
};

export const NOTE_CONTENT_MAX = 1000;

/** Treat timestamps within this window as the same bookmark. */
export const NOTE_TIMESTAMP_EPSILON = 0.35;
