import { notFound } from "next/navigation";
import { PracticeSubjectHomeClient } from "@/app/components/practice/PracticeSubjectHomeClient";
import { isPracticeSubjectSlug, type PracticeSubjectSlug } from "@/lib/practiceTypes";

type PageProps = {
  params: Promise<{ subject: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
};

export default async function PracticeSubjectPage({ params, searchParams }: PageProps) {
  const { subject } = await params;
  const sp = await searchParams;
  const navEntryFrom = Array.isArray(sp.from) ? sp.from[0] : sp.from;
  if (!isPracticeSubjectSlug(subject)) notFound();

  return (
    <PracticeSubjectHomeClient
      subject={subject as PracticeSubjectSlug}
      navEntryFrom={navEntryFrom ?? null}
    />
  );
}
