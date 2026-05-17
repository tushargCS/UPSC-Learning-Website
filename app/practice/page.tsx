import Link from "next/link";
import { AuthBackButton } from "@/app/components/auth/AuthBackButton";
import { SELECTOR_SUBJECTS } from "@/models/selectorSubject";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";

export const metadata = {
  title: "Practice · UPSC Practice Portal",
  description: "Choose a subject for topic-wise practice, PYQs, and chapter-wise drills.",
};

function subjectToSlug(name: (typeof SELECTOR_SUBJECTS)[number]): PracticeSubjectSlug {
  return name.toLowerCase() as PracticeSubjectSlug;
}

export default function PracticeHubPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <AuthBackButton href="/" block />

      <div className="mb-8">
        <p className="text-sm font-medium text-primary">Practice</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
          Choose a subject
        </h1>
        <p className="mt-2 max-w-xl text-slate-600">
          Pick Polity, History, or Economy — then choose how you want to practice.
        </p>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        {SELECTOR_SUBJECTS.map((subject) => {
          const slug = subjectToSlug(subject);
          return (
            <li key={subject}>
              <Link
                href={`/practice/${slug}?from=practice_home`}
                className="flex min-h-[7.5rem] flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-6 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-card-hover"
              >
                <span className="text-lg font-semibold text-slate-900">{subject}</span>
                <span className="mt-4 text-sm font-semibold text-primary">Open practice →</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
