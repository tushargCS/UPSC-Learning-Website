/** Normalize YouTube watch or embed URLs to `/embed/{id}` for iframes. */
export function toYouTubeEmbedUrl(input: string | null | undefined): string | null {
  const id = extractYouTubeVideoId(input);
  return id ? `https://www.youtube.com/embed/${id}` : null;
}

/** Extract a YouTube video id from watch, embed, or youtu.be URLs. */
export function extractYouTubeVideoId(input: string | null | undefined): string | null {
  if (!input?.trim()) return null;
  const s = input.trim();
  try {
    const u = new URL(s.startsWith("//") ? `https:${s}` : s);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = u.pathname.replace(/^\//, "").split("/")[0];
      return id || null;
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      if (u.pathname.startsWith("/embed/")) {
        return u.pathname.split("/")[2]?.split("?")[0] ?? null;
      }
      const v = u.searchParams.get("v");
      if (v) return v;
    }
  } catch {
    return null;
  }
  return null;
}

/** True for direct file URLs playable by HTML5 `<video>`. */
export function isHtml5VideoUrl(input: string | null | undefined): boolean {
  if (!input?.trim()) return false;
  if (extractYouTubeVideoId(input)) return false;
  try {
    const u = new URL(input.trim());
    return /\.(mp4|webm|ogg)(\?|$)/i.test(u.pathname);
  } catch {
    return /\.(mp4|webm|ogg)(\?|$)/i.test(input.trim());
  }
}
