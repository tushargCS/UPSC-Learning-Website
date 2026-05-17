import { create } from "zustand";
import {
  SELECTOR_SUBJECTS,
  type SelectorSubject,
} from "@/models/selectorSubject";

const STORAGE_KEY = "selectedSubject";

function readStoredSubject(): SelectorSubject {
  if (typeof window === "undefined") return "Polity";
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw && SELECTOR_SUBJECTS.includes(raw as SelectorSubject)) {
    return raw as SelectorSubject;
  }
  return "Polity";
}

type SubjectStore = {
  selected: SelectorSubject;
  setSelected: (subject: SelectorSubject) => void;
  hydrateFromStorage: () => void;
};

export const useSubjectStore = create<SubjectStore>((set) => ({
  selected: "Polity",
  setSelected: (subject) => {
    localStorage.setItem(STORAGE_KEY, subject);
    set({ selected: subject });
  },
  hydrateFromStorage: () => set({ selected: readStoredSubject() }),
}));
