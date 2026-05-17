/** True if `tz` is a valid IANA time zone for Intl (e.g. `Asia/Kolkata`). */
export function isValidIanaTimeZone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/**
 * YYYY-MM-DD for the civil calendar day of `date` in `timeZone`.
 * Aligns with how users read `react-calendar` tiles in that zone.
 */
export function calendarDayKeyInTimeZone(date: Date, timeZone: string): string {
  const zone = isValidIanaTimeZone(timeZone) ? timeZone : "UTC";
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Local civil date at noon — stable `react-calendar` controlled value for a YYYY-MM-DD key
 * (avoids UTC parsing shifting the highlighted tile).
 */
export function parseDayKeyToLocalNoon(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map((p) => Number(p));
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) {
    return new Date(NaN);
  }
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}
