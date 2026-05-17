import { AppError, badRequest, serviceUnavailable } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requireSession } from "@/lib/requireSession";
import { resolveDifficultyForHybrid } from "@/lib/practiceDifficulty";
import type { PracticeSessionRequestBody } from "@/lib/practiceScopeTypes";
import { isPracticeSubjectSlug, type PracticeModeSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import { buildScopedHybridPracticeQuestionSet } from "@/services/hybridPracticeSessionService";
import {
  resolveChapterSelections,
  resolveTopicSelections,
} from "@/services/practiceScopeService";

export const dynamic = "force-dynamic";

const PRACTICE_TIMER_SECONDS = 600;

function normalizeMode(raw: string | undefined): PracticeModeSlug | null {
  const m = (raw ?? "").trim().toLowerCase();
  if (m === "topic" || m === "topic-wise") return "topic-wise";
  if (m === "chapter" || m === "chapter-wise") return "chapter-wise";
  return null;
}

export const POST = withApiRoute(async (request) => {
  const { userId } = await requireSession();
  const body = await parseJsonBody<PracticeSessionRequestBody>(request);

  const subject = body.subject ?? "";
  if (!isPracticeSubjectSlug(subject)) {
    throw badRequest("Invalid subject");
  }

  const mode = normalizeMode(body.mode);
  if (!mode) {
    throw badRequest("Invalid mode (use topic or chapter)");
  }

  const selections = Array.isArray(body.selections)
    ? body.selections.filter((s) => typeof s === "string" && s.trim().length > 0).map((s) => s.trim())
    : [];

  if (selections.length === 0) {
    throw badRequest("Select at least one topic or chapter");
  }

  const slug = subject as PracticeSubjectSlug;
  const difficulty = resolveDifficultyForHybrid(userId);

  const resolved =
    mode === "topic-wise"
      ? await resolveTopicSelections(slug, selections)
      : await resolveChapterSelections(slug, selections);

  if (resolved.names.length === 0) {
    throw badRequest("No valid selections");
  }

  const practiceMode = mode as "topic-wise" | "chapter-wise";
  const { questions, meta } = await buildScopedHybridPracticeQuestionSet(slug, {
    mode: practiceMode,
    selectionIds: resolved.ids,
    selectionNames: resolved.names,
    difficulty,
    userId,
  });

  if (questions.length === 0) {
    throw new AppError(
      mode === "topic-wise"
        ? "Could not generate questions for the selected topics. Add bank items in Admin or check AI keys."
        : "Could not generate questions for the selected chapters. Add bank items in Admin or check AI keys.",
      503,
      { code: "service_unavailable", extras: { hybrid: meta } },
    );
  }

  return jsonOk({
    questions,
    timerSeconds: PRACTICE_TIMER_SECONDS,
    questionCount: questions.length,
    hybrid: meta,
    mode,
    selections: resolved.names,
    selectionIds: resolved.ids,
  });
}, "[practice/session POST]");
