"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import type { PracticeModeSlug, PracticeSubjectSlug } from "@/lib/practiceTypes";
import { PracticeTestClient } from "@/app/components/practice/PracticeTestClient";
import type { PracticeRunBundleV1 } from "@/lib/practiceScopeTypes";
import { PRACTICE_RUN_STORAGE_KEY } from "@/lib/practiceRunStorage";
import { BackLink } from "@/app/components/navigation/BackLink";

type Props = {
  subject: PracticeSubjectSlug;
  mode: Extract<PracticeModeSlug, "topic-wise" | "chapter-wise">;
};

export function PracticeScopedRunClient({ subject, mode }: Props) {
  const router = useRouter();
  const { status } = useSession();
  const [bundle, setBundle] = useState<PracticeRunBundleV1 | null>(null);
  const [checked, setChecked] = useState(false);

  const readBundle = useCallback((): PracticeRunBundleV1 | null => {
    if (typeof window === "undefined") return null;
    try {
      const raw = sessionStorage.getItem(PRACTICE_RUN_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as PracticeRunBundleV1;
      if (
        parsed?.v !== 1 ||
        parsed.subject !== subject ||
        parsed.mode !== mode ||
        !Array.isArray(parsed.questions) ||
        parsed.questions.length === 0
      ) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }, [subject, mode]);

  useEffect(() => {
    if (status !== "authenticated") return;
    setBundle(readBundle());
    setChecked(true);
  }, [status, readBundle]);

  if (status === "loading" || !checked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading practice…
      </div>
    );
  }

  if (status !== "authenticated") {
    router.replace(`/practice/${subject}/${mode}`);
    return null;
  }

  if (!bundle) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <p className="text-sm text-slate-700">No active practice session.</p>
        <BackLink
          href={`/practice/${subject}/${mode}`}
          label="Choose topics and start again"
          block
        />
      </div>
    );
  }

  return <PracticeTestClient subject={subject} mode={mode} scopedBundle={bundle} />;
}
