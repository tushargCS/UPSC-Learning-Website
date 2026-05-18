"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  isPracticeSubjectSlug,
  subjectBannerLabel,
  subjectTitle,
  type PracticeSubjectSlug,
} from "@/lib/practiceTypes";

export type AdminSubjectContextValue = {
  subject: PracticeSubjectSlug;
  setSubject: (next: PracticeSubjectSlug) => void;
  subjectTitle: string;
  subjectBanner: string;
  /** Update URL query while preserving other params (e.g. tab, mode). */
  setQueryParam: (key: string, value: string) => void;
};

const AdminSubjectContext = createContext<AdminSubjectContextValue | null>(null);

function useAdminSubjectState(): AdminSubjectContextValue {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const raw = searchParams.get("subject") ?? "";
  const subject: PracticeSubjectSlug = isPracticeSubjectSlug(raw) ? raw : "polity";

  const replaceParams = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(searchParams.toString());
      mutate(params);
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const setSubject = useCallback(
    (next: PracticeSubjectSlug) => {
      replaceParams((params) => {
        params.set("subject", next);
      });
    },
    [replaceParams],
  );

  const setQueryParam = useCallback(
    (key: string, value: string) => {
      replaceParams((params) => {
        params.set(key, value);
      });
    },
    [replaceParams],
  );

  return useMemo(
    () => ({
      subject,
      setSubject,
      subjectTitle: subjectTitle(subject),
      subjectBanner: subjectBannerLabel(subject),
      setQueryParam,
    }),
    [subject, setSubject, setQueryParam],
  );
}

export function AdminSubjectProvider({ children }: { children: ReactNode }) {
  const value = useAdminSubjectState();
  return (
    <AdminSubjectContext.Provider value={value}>{children}</AdminSubjectContext.Provider>
  );
}

/** Canonical admin subject from URL (`?subject=`). Must be used inside AdminSubjectProvider. */
export function useAdminSubject(): AdminSubjectContextValue {
  const ctx = useContext(AdminSubjectContext);
  if (!ctx) {
    throw new Error("useAdminSubject must be used within AdminSubjectProvider");
  }
  return ctx;
}
