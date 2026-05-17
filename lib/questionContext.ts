import type { PracticeModeSlug } from "@/lib/practiceTypes";

export function bankContextForPractice(mode: PracticeModeSlug): string {
  return `practice:${mode}`;
}

export const BANK_CONTEXT_TEST = "test";
