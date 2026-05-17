export const SELECTOR_SUBJECTS = ["Polity", "History", "Economy"] as const;

export type SelectorSubject = (typeof SELECTOR_SUBJECTS)[number];
