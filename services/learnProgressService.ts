import "server-only";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { isPracticeSubjectSlug } from "@/lib/practiceTypes";
import { prisma } from "@/db/prisma";
import { isTopicProgressStatus, type TopicProgressStatus } from "@/lib/topicProgressStatus";

export async function fetchTopicProgressMap(
  userId: string,
  subject: PracticeSubjectSlug,
): Promise<Record<string, TopicProgressStatus>> {
  const rows = await prisma.learnTopicProgress.findMany({
    where: { userId, subject },
    select: { topicId: true, status: true },
  });
  const out: Record<string, TopicProgressStatus> = {};
  for (const r of rows) {
    if (isTopicProgressStatus(r.status)) out[r.topicId] = r.status;
  }
  return out;
}

export async function upsertTopicProgress(
  userId: string,
  subject: PracticeSubjectSlug,
  topicId: string,
  status: TopicProgressStatus,
): Promise<void> {
  if (!isPracticeSubjectSlug(subject)) return;
  await prisma.learnTopicProgress.upsert({
    where: {
      userId_subject_topicId: { userId, subject, topicId },
    },
    create: { userId, subject, topicId, status },
    update: { status },
  });
}
