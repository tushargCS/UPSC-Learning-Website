"use client";

import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import type { SelectorSubject } from "@/models/selectorSubject";
import { useSubjectStore } from "@/app/store/useSubjectStore";

function subjectToSlug(s: SelectorSubject): PracticeSubjectSlug {
  return s.toLowerCase() as PracticeSubjectSlug;
}

export function HomeHero() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const subject = useSubjectStore((s) => s.selected);
  const slug = subjectToSlug(subject);

  const goLearn = () => router.push(`/learn/${slug}`);
  const goPractice = () => router.push("/practice");

  return (
    <section className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-8 shadow-card md:p-10">
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-primary-muted/40 blur-3xl"
        aria-hidden
      />
      <div className="relative mx-auto max-w-3xl text-center">
        {status === "authenticated" && session?.user ? (
          <p className="mb-4 text-sm font-medium text-primary">
            Welcome back,{" "}
            <span className="text-slate-800">
              {session.user.name?.trim() || session.user.email}
            </span>
          </p>
        ) : null}

        <h1 className="text-balance text-3xl font-semibold tracking-tight text-slate-900 md:text-4xl md:leading-tight">
          Master UPSC with Structured Learning & Smart Practice
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-pretty text-base leading-relaxed text-slate-600 md:text-lg">
          Learn concepts, practice questions, and take mock tests — all in one place.
        </p>

        <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:justify-center">
          <button
            type="button"
            onClick={goLearn}
            className="inline-flex h-12 items-center justify-center rounded-xl bg-primary px-8 text-sm font-semibold text-primary-foreground shadow-sm transition duration-200 ease-out hover:bg-primary-hover hover:shadow-md"
          >
            Start Learning
          </button>
          <button
            type="button"
            onClick={goPractice}
            className="inline-flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-white px-8 text-sm font-semibold text-slate-800 transition duration-200 ease-out hover:border-slate-300 hover:bg-slate-50"
          >
            Explore Practice
          </button>
        </div>
      </div>
    </section>
  );
}
