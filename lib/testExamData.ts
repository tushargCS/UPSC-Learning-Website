import type { PracticeSubjectSlug } from "@/lib/practiceTypes";

/** Expected full mock length when the bank is fully seeded. */
export const TEST_QUESTION_COUNT = 50;

/** 50 minutes for 50 questions (1 minute per question) */
export const TEST_DURATION_SECONDS = 50 * 60;

/** First batch returned immediately; remaining load in background */
export const TEST_INITIAL_BATCH_SIZE = 10;

/** Questions per background generation request */
export const TEST_BATCH_SIZE = 10;
