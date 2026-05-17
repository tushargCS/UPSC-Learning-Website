import { badRequest, serviceUnavailable } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import {
  isPracticeModeSlug,
  isPracticeSubjectSlug,
  type PracticeModeSlug,
  type PracticeSubjectSlug,
} from "@/lib/practiceTypes";
import { BANK_CONTEXT_TEST } from "@/lib/questionContext";
import {
  fetchBankQuestionsForPractice,
  fetchBankQuestionsForTest,
} from "@/services/bankQuestionService";

export const dynamic = "force-dynamic";

const PRACTICE_TIMER_SECONDS = 600;

export const GET = withApiRoute(async (request) => {
  const { searchParams } = new URL(request.url);
  const subject = searchParams.get("subject") ?? "";
  const mode = searchParams.get("mode");
  const context = searchParams.get("context");

  if (!isPracticeSubjectSlug(subject)) {
    throw badRequest("Invalid subject");
  }

  const slug = subject as PracticeSubjectSlug;

  if (context === "test" || context === BANK_CONTEXT_TEST) {
    const questions = await fetchBankQuestionsForTest(slug);
    if (questions.length === 0) {
      throw serviceUnavailable(
        "No test questions in database. Run: npm run db:push && npm run db:seed",
      );
    }
    return jsonOk({
      questions,
      timerSeconds: null,
      questionCount: questions.length,
    });
  }

  if (!mode || !isPracticeModeSlug(mode)) {
    throw badRequest("Missing or invalid mode (topic-wise, pyq, chapter-wise)");
  }

  const m = mode as PracticeModeSlug;

  if (m === "topic-wise" || m === "chapter-wise") {
    throw badRequest(
      "Topic-wise and chapter-wise sessions must be started from the setup screen (POST /api/practice/session).",
    );
  }

  const questions = await fetchBankQuestionsForPractice(slug, m);
  if (questions.length === 0) {
    throw serviceUnavailable(
      "No practice questions in database. Run: npm run db:push && npm run db:seed",
    );
  }

  return jsonOk({
    questions,
    timerSeconds: PRACTICE_TIMER_SECONDS,
    questionCount: questions.length,
  });
}, "[questions GET]");
