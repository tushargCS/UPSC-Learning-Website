/** Normalize YouTube watch or embed URLs to `/embed/{id}` for iframes. */
export function toYouTubeEmbedUrl(input: string | null | undefined): string | null {
  const id = extractYouTubeVideoId(input);
  return id ? `https://www.youtube.com/embed/${id}` : null;
}

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "www.youtube-nocookie.com",
  "youtube-nocookie.com",
]);

function idFromPathSegment(pathname: string, prefix: string): string | null {
  if (!pathname.startsWith(prefix)) return null;
  const id = pathname.slice(prefix.length).split("/")[0]?.split("?")[0];
  return id && /^[\w-]{6,}$/.test(id) ? id : null;
}

/** Extract a YouTube video id from common watch, embed, live, and short URLs. */
export function extractYouTubeVideoId(input: string | null | undefined): string | null {
  if (!input?.trim()) return null;
  const s = input.trim();
  try {
    const u = new URL(s.startsWith("//") ? `https:${s}` : s);
    const host = u.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      const id = u.pathname.replace(/^\//, "").split("/")[0]?.split("?")[0];
      return id && id.length >= 6 ? id : null;
    }

    if (!YOUTUBE_HOSTS.has(host)) return null;

    const fromEmbed = idFromPathSegment(u.pathname, "/embed/");
    if (fromEmbed) return fromEmbed;

    const fromLive = idFromPathSegment(u.pathname, "/live/");
    if (fromLive) return fromLive;

    const fromShorts = idFromPathSegment(u.pathname, "/shorts/");
    if (fromShorts) return fromShorts;

    const fromV = idFromPathSegment(u.pathname, "/v/");
    if (fromV) return fromV;

    const v = u.searchParams.get("v");
    if (v && v.length >= 6) return v;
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
