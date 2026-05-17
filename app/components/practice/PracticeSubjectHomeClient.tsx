"use client";

import { useRouter } from "next/navigation";
import { AuthBackButton } from "@/app/components/auth/AuthBackButton";
import { buildPyqSetupHref, resolvePracticeNavParentHref } from "@/lib/practiceNavSource";
import type { PracticeModeSlug, PracticeSubjectSlug } from "@/lib/practiceTypes";
import { subjectTitle } from "@/lib/practiceTypes";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { LockGlyph } from "@/app/components/icons/LockGlyph";

type Props = { subject: PracticeSubjectSlug; navEntryFrom?: string | null };

function LayersIcon() {
  return (
    <svg
      className="h-9 w-9 text-primary"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      aria-hidden
    >
      <path d="M12 2L2 7l10 5 10-5-10-5z" />
      <path d="M2 17l10 5 10-5" />
      <path d="M2 12l10 5 10-5" />
    </svg>
  );
}

function ScrollIcon() {
  return (
    <svg
      className="h-9 w-9 text-primary"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      aria-hidden
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <path d="M8 13h8M8 17h8M8 9h2" />
    </svg>
  );
}

function BookStackIcon() {
  return (
    <svg
      className="h-9 w-9 text-primary"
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

const MODES: {
  slug: PracticeModeSlug;
  title: string;
  description: string;
  Icon: typeof LayersIcon;
}[] = [
  {
    slug: "topic-wise",
    title: "Topic-wise Practice",
    description: "Sharpen concepts with focused items by theme.",
    Icon: LayersIcon,
  },
  {
    slug: "pyq",
    title: "PYQ",
    description: "Previous-year style questions for exam realism.",
    Icon: ScrollIcon,
  },
  {
    slug: "chapter-wise",
    title: "Chapter-wise",
    description: "Structured coverage aligned to syllabus chapters.",
    Icon: BookStackIcon,
  },
];

export function PracticeSubjectHomeClient({ subject, navEntryFrom = null }: Props) {
  const router = useRouter();
  const { ensureOrPrompt, isLoggedIn } = useAuthGuard("practice");

  const subjectBackHref = resolvePracticeNavParentHref(navEntryFrom, subject, "/practice");

  const startMode = (slug: PracticeModeSlug) => {
    const path =
      slug === "pyq"
        ? buildPyqSetupHref(subject)
        : `/practice/${subject}/${slug}`;
    if (ensureOrPrompt({ returnTo: path })) {
      router.push(path);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-6xl">
        <AuthBackButton href={subjectBackHref} block fallbackHref="/practice" />

        <div className="mb-8">
          <p className="text-sm font-medium text-primary">Practice</p>
          <h1 className="text-3xl font-semibold text-slate-900">{subjectTitle(subject)}</h1>
          <p className="mt-1 text-slate-600">
            Choose a mode to start a 10-question timed session.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {MODES.map(({ slug, title, description, Icon }) => (
            <article
              key={slug}
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-card-hover"
            >
              <Icon />
              <h2 className="mt-4 text-lg font-semibold text-slate-900">{title}</h2>
              <p className="mt-2 flex-1 text-sm text-slate-600">{description}</p>
              <button
                type="button"
                title={isLoggedIn ? undefined : "Login required"}
                onClick={() => startMode(slug)}
                className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
              >
                {!isLoggedIn ? <LockGlyph className="h-4 w-4 shrink-0 opacity-90" /> : null}
                Start Practice
              </button>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
