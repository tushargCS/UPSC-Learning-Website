import { notFound } from "next/navigation";
import { TestExamClient } from "@/app/components/test/TestExamClient";
import { isPracticeSubjectSlug } from "@/lib/practiceTypes";

type PageProps = { params: Promise<{ subject: string }> };

export default async function TestSubjectPage({ params }: PageProps) {
  const { subject } = await params;
  if (!isPracticeSubjectSlug(subject)) {
    notFound();
  }

  return <TestExamClient key={subject} subject={subject} />;
}
