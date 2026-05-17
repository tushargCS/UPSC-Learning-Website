import type { SelectorSubject } from "@/models/selectorSubject";

export type ActivityType = "Practice" | "Test";

export type DayRecord = Partial<
  Record<ActivityType, { score: number; total: number }>
>;

export type SubjectPerformance = Record<string, DayRecord>;

export type PerformanceData = Record<SelectorSubject, SubjectPerformance>;
