export type TopicProgressStatus = "not_started" | "in_progress" | "completed";

export function isTopicProgressStatus(s: string): s is TopicProgressStatus {
  return s === "not_started" || s === "in_progress" || s === "completed";
}
