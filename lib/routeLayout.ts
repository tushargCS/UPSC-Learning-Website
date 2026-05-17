/** Routes that use a full-width immersive layout (no site header/footer). */
export function isImmersiveRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  if (pathname.startsWith("/learn")) return true;
  if (pathname.startsWith("/test")) return true;
  if (/\/practice\/[^/]+\/[^/]+\/run$/.test(pathname)) return true;
  if (/\/practice\/[^/]+\/pyq\/run$/.test(pathname)) return true;
  return false;
}

/** Practice / test run screens with timer + question UI. */
export function isExamRunRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  if (pathname.startsWith("/test/") && pathname !== "/test") return true;
  if (/\/practice\/[^/]+\/[^/]+\/run$/.test(pathname)) return true;
  if (/\/practice\/[^/]+\/pyq\/run$/.test(pathname)) return true;
  return false;
}
