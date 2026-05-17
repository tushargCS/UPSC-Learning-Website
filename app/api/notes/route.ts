import { badRequest, conflict } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireSession } from "@/lib/requireSession";
import { isPracticeSubjectSlug } from "@/lib/practiceTypes";
import { NOTE_CONTENT_MAX } from "@/lib/noteTypes";
import { createNote, listNotesForLecture } from "@/services/noteService";

export const dynamic = "force-dynamic";

export const GET = withApiRoute(async (request) => {
  const { userId } = await requireSession();

  const { searchParams } = new URL(request.url);
  const lectureId = (searchParams.get("lectureId") ?? "").trim();
  const courseId = (searchParams.get("courseId") ?? "").trim();

  if (!lectureId) {
    throw badRequest("Missing lectureId");
  }
  if (!courseId || !isPracticeSubjectSlug(courseId)) {
    throw badRequest("Invalid courseId");
  }

  const notes = await listNotesForLecture(userId, courseId, lectureId);
  return jsonOk({
    notes: notes.map((n) => ({
      id: n.id,
      userId: n.userId,
      courseId: n.courseId,
      lectureId: n.lectureId,
      timestamp: n.timestamp,
      content: n.content,
      createdAt: n.createdAt.toISOString(),
    })),
  });
}, "[notes GET]");

type PostBody = {
  courseId?: string;
  lectureId?: string;
  timestamp?: number;
  content?: string;
};

export const POST = withApiRoute(async (request) => {
  const { userId } = await requireSession();
  const body = await parseJsonBody<PostBody>(request);

  const courseId = (body.courseId ?? "").trim();
  const lectureId = (body.lectureId ?? "").trim();
  const timestamp = body.timestamp;
  const content = typeof body.content === "string" ? body.content : "";

  if (!lectureId) {
    throw badRequest("Missing lectureId");
  }
  if (!courseId || !isPracticeSubjectSlug(courseId)) {
    throw badRequest("Invalid courseId");
  }
  if (typeof timestamp !== "number" || !Number.isFinite(timestamp) || timestamp < 0) {
    throw badRequest("Invalid timestamp");
  }
  if (!content.trim()) {
    throw badRequest("Note content is required");
  }
  if (content.length > NOTE_CONTENT_MAX) {
    throw badRequest(`Note must be at most ${NOTE_CONTENT_MAX} characters`);
  }

  try {
    const note = await createNote({
      userId,
      courseId,
      lectureId,
      timestamp,
      content,
    });
    return jsonOk({
      note: {
        id: note.id,
        userId: note.userId,
        courseId: note.courseId,
        lectureId: note.lectureId,
        timestamp: note.timestamp,
        content: note.content,
        createdAt: note.createdAt.toISOString(),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message === "DUPLICATE_TIMESTAMP") {
      throw conflict("A note already exists at this timestamp");
    }
    if (message === "EMPTY_CONTENT") {
      throw badRequest("Note content is required");
    }
    throw err;
  }
}, "[notes POST]");
