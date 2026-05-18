import { toYouTubeEmbedUrl } from "@/lib/youtubeEmbed";

const SLUG_MAX = 120;

export function slugifyTitle(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  const s = base.slice(0, SLUG_MAX) || "item";
  return s;
}

export function assertNonEmptyString(v: unknown, field: string): string {
  if (typeof v !== "string" || v.trim().length === 0) {
    throw new ValidationError(`${field} must be a non-empty string`);
  }
  return v.trim();
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export function parseSortOrder(v: unknown, field: string): number {
  if (typeof v === "number" && Number.isFinite(v)) return Math.trunc(v);
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    if (Number.isFinite(n)) return Math.trunc(n);
  }
  throw new ValidationError(`${field} must be a finite number`);
}

export function parseParagraphsArray(v: unknown): string[] {
  if (!Array.isArray(v)) {
    throw new ValidationError("paragraphs must be an array of strings");
  }
  const out: string[] = [];
  for (let i = 0; i < v.length; i++) {
    const item = v[i];
    if (typeof item !== "string") {
      throw new ValidationError(`paragraphs[${i}] must be a string`);
    }
    out.push(item);
  }
  return out;
}

/** Returns normalized embed URL or null if empty; throws if non-empty but invalid. */
export function parseOptionalVideoUrl(v: unknown): string | null {
  if (v === undefined || v === null || v === "") return null;
  if (typeof v !== "string") {
    throw new ValidationError("videoUrl must be a string");
  }
  const t = v.trim();
  if (!t) return null;
  const embed = toYouTubeEmbedUrl(t);
  if (!embed) {
    throw new ValidationError(
      "videoUrl must be a valid YouTube URL (watch, embed, live, shorts, or youtu.be)",
    );
  }
  return embed;
}
