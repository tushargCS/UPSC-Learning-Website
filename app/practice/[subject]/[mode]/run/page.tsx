import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PracticeScopedRunClient } from "@/app/components/practice/PracticeScopedRunClient";
import {
  isPracticeModeSlug,
  isPracticeSubjectSlug,
} from "@/lib/practiceTypes";

type PageProps = { params: Promise<{ subject: string; mode: string }> };

export default async function PracticeScopedRunPage({ params }: PageProps) {
  const { subject, mode } = await params;
  if (!isPracticeSubjectSlug(subject) || !isPracticeModeSlug(mode)) {
    notFound();
  }

  if (mode !== "topic-wise" && mode !== "chapter-wise") {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
          Loading practice…
        </div>
      }
    >
      <PracticeScopedRunClient subject={subject} mode={mode} />
    </Suspense>
  );
}
