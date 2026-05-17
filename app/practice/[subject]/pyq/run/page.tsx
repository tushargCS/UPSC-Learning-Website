import { notFound } from "next/navigation";
import { PyqRunClient } from "@/app/components/practice/PyqRunClient";
import { isPracticeSubjectSlug } from "@/lib/practiceTypes";

type PageProps = { params: Promise<{ subject: string }> };

export default async function PyqRunPage({ params }: PageProps) {
  const { subject } = await params;
  if (!isPracticeSubjectSlug(subject)) {
    notFound();
  }
  return <PyqRunClient key={subject} subject={subject} />;
}
