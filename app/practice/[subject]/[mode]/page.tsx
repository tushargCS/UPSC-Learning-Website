import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { PracticeScopeSetupClient } from "@/app/components/practice/PracticeScopeSetupClient";
import {
  isPracticeModeSlug,
  isPracticeSubjectSlug,
} from "@/lib/practiceTypes";

type PageProps = { params: Promise<{ subject: string; mode: string }> };

export default async function PracticeModePage({ params }: PageProps) {
  const { subject, mode } = await params;
  if (!isPracticeSubjectSlug(subject) || !isPracticeModeSlug(mode)) {
    notFound();
  }

  if (mode === "pyq") {
    redirect(`/practice/${subject}/pyq/setup?from=subject_modes`);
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
      <PracticeScopeSetupClient subject={subject} mode={mode} />
    </Suspense>
  );
}
