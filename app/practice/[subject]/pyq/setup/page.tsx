import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PyqSetupClient } from "@/app/components/practice/PyqSetupClient";
import { isPracticeSubjectSlug } from "@/lib/practiceTypes";

type PageProps = { params: Promise<{ subject: string }> };

export default async function PyqSetupPage({ params }: PageProps) {
  const { subject } = await params;
  if (!isPracticeSubjectSlug(subject)) {
    notFound();
  }
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
          Loading…
        </div>
      }
    >
      <PyqSetupClient subject={subject} />
    </Suspense>
  );
}
