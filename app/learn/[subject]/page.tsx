import { Suspense } from "react";
import { notFound } from "next/navigation";
import { LearnCourseClient } from "@/app/components/learn/LearnCourseClient";
import { isPracticeSubjectSlug } from "@/lib/practiceTypes";

type PageProps = { params: Promise<{ subject: string }> };

function LearnFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center bg-slate-100 text-sm text-slate-500">
      Loading course…
    </div>
  );
}

export default async function LearnSubjectPage({ params }: PageProps) {
  const { subject } = await params;
  if (!isPracticeSubjectSlug(subject)) {
    notFound();
  }

  return (
    <Suspense fallback={<LearnFallback />}>
      <LearnCourseClient subject={subject} />
    </Suspense>
  );
}
