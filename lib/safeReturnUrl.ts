/** Safe internal path for post-login redirect (blocks open redirects). */
export function safeReturnPath(raw: string | undefined | null): string {
  if (!raw || typeof raw !== "string") return "/";
  const t = raw.trim();
  if (!t.startsWith("/") || t.startsWith("//")) return "/";
  return t;
}

function firstString(v: string | string[] | undefined | null): string | undefined {
  if (v == null) return undefined;
  return typeof v === "string" ? v : v[0];
}

/**
 * Reads `redirect` first, then legacy `callbackUrl`.
 * Returns `null` when neither is set or result is only "/".
 */
export function parseAuthRedirectFromSearch(sp: {
  redirect?: string | string[] | null;
  callbackUrl?: string | string[] | null;
}): string | null {
  const raw = firstString(sp.redirect)?.trim() || firstString(sp.callbackUrl)?.trim();
  if (!raw) return null;
  const p = safeReturnPath(raw);
  if (p === "/") return null;
  return p;
}

/** After login/signup: use safe `returnPath` when set, otherwise home. */
export function postAuthDestination(returnPath: string | null | undefined): string {
  if (returnPath == null || returnPath === "") return "/";
  return safeReturnPath(returnPath);
}

/** Append ?redirect=… for auth links (omits query when there is no meaningful path). */
export function withAuthQuery(
  base: "/login" | "/signup" | "/forgot-password",
  returnTo?: string | null,
): string {
  if (returnTo == null || returnTo === "") return base;
  const path = safeReturnPath(returnTo);
  if (path === "/") return base;
  const q = new URLSearchParams();
  q.set("redirect", path);
  return `${base}?${q.toString()}`;
}
