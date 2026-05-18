"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSession } from "next-auth/react";
import type { StudyAction } from "@/models/studyAction";
import type { SelectorSubject } from "@/models/selectorSubject";
import type { PracticeSubjectSlug } from "@/lib/practiceTypes";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { LockGlyph } from "@/app/components/icons/LockGlyph";

function subjectToPracticeSlug(s: SelectorSubject): PracticeSubjectSlug {
  return s.toLowerCase() as PracticeSubjectSlug;
}

function BookIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      aria-hidden
    >
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  );
}

function PencilIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      aria-hidden
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
    </svg>
  );
}

function ChartIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      aria-hidden
    >
      <path d="M3 3v18h18" />
      <path d="M7 12v5" />
      <path d="M12 8v9" />
      <path d="M17 5v12" />
    </svg>
  );
}

type CardDef = {
  action: StudyAction;
  title: string;
  description: string;
  cta: string;
  icon: ReactNode;
};

const CARDS: CardDef[] = [
  {
    action: "learn",
    title: "Learn",
    description: "Structured concept-wise content",
    cta: "Start Learning",
    icon: <BookIcon className="h-8 w-8 text-primary" />,
  },
  {
    action: "practice",
    title: "Practice",
    description: "Topic-wise MCQs",
    cta: "Start Practice",
    icon: <PencilIcon className="h-8 w-8 text-primary" />,
  },
  {
    action: "test",
    title: "Test",
    description: "Full-length timed mock exams",
    cta: "Take Test",
    icon: <ChartIcon className="h-8 w-8 text-primary" />,
  },
];

type Props = { subject: SelectorSubject };

const CTA_CLASS =
  "mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition duration-200 hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function StudyModeCards({ subject }: Props) {
  const router = useRouter();
  const { status } = useSession();
  const slug = subjectToPracticeSlug(subject);
  const testGuard = useAuthGuard("test");

  const learnHref = `/learn/${slug}`;
  const practiceHref = `/practice/${slug}?from=dashboard`;
  const testHref = `/test/${slug}`;

  useEffect(() => {
    router.prefetch(learnHref);
    router.prefetch(practiceHref);
    router.prefetch(testHref);
  }, [router, learnHref, practiceHref, testHref]);

  const runTest = () => {
    if (testGuard.ensureOrPrompt({ returnTo: testHref })) {
      router.push(testHref);
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-3 md:gap-6">
      {CARDS.map((card) => (
        <article
          key={card.action}
          className="flex flex-col rounded-xl border border-slate-200/90 bg-white p-6 shadow-card transition duration-200 ease-out hover:-translate-y-1 hover:shadow-card-hover"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-muted/50">
            {card.icon}
          </div>
          <h3 className="mt-4 text-lg font-semibold text-slate-900">{card.title}</h3>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
            {card.description}
          </p>
          {card.action === "learn" ? (
            <Link href={learnHref} prefetch className={CTA_CLASS}>
              {card.cta}
            </Link>
          ) : card.action === "practice" ? (
            <Link href={practiceHref} prefetch className={CTA_CLASS}>
              {card.cta}
            </Link>
          ) : (
            <button
              type="button"
              title={status !== "authenticated" ? "Login required" : undefined}
              onClick={runTest}
              className={CTA_CLASS}
            >
              {status !== "authenticated" ? (
                <LockGlyph className="h-4 w-4 shrink-0 opacity-90" />
              ) : null}
              {card.cta}
            </button>
          )}
        </article>
      ))}
    </div>
  );
}
