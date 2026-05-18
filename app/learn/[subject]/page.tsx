import { notFound } from "next/navigation";
import { LearnCourseClient } from "@/app/components/learn/LearnCourseClient";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";
import { getCachedLearnCurriculum } from "@/services/learnCurriculumCache";

type PageProps = { params: Promise<{ subject: string }> };

export default async function LearnSubjectPage({ params }: PageProps) {
  const { subject } = await params;
  if (!isPracticeSubjectSlug(subject)) {
    notFound();
  }

  const chapters = await getCachedLearnCurriculum(subject as PracticeSubjectSlug);

  return <LearnCourseClient subject={subject} initialChapters={chapters} />;
}
