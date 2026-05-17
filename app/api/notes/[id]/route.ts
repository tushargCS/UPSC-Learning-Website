import { badRequest, notFound } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { requireSession } from "@/lib/requireSession";
import { deleteNoteForUser } from "@/services/noteService";

export const dynamic = "force-dynamic";

type RouteCtx = { params: Promise<{ id: string }> };

export const DELETE = withApiRoute<RouteCtx>(async (_request, { params }) => {
  const { userId } = await requireSession();

  const { id } = await params;
  if (!id?.trim()) {
    throw badRequest("Missing note id");
  }

  const deleted = await deleteNoteForUser(id.trim(), userId);
  if (!deleted) {
    throw notFound("Note not found");
  }

  return jsonOk({ ok: true });
}, "[notes/[id] DELETE]");
