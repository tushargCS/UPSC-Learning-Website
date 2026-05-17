/**
 * Runtime connection string for Prisma Client (pooled on Supabase/Vercel).
 * Appends `connection_limit=1` for serverless when not already present.
 */
export function getPrismaDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) return undefined;

  if (raw.startsWith("file:")) {
    return raw;
  }

  if (!raw.startsWith("postgresql://") && !raw.startsWith("postgres://")) {
    return raw;
  }

  try {
    const url = new URL(raw);
    if (!url.searchParams.has("connection_limit")) {
      url.searchParams.set("connection_limit", "1");
    }
    return url.toString();
  } catch {
    return raw;
  }
}

/** True when DATABASE_URL targets PostgreSQL (production / Supabase). */
export function isPostgresDatabaseUrl(url?: string): boolean {
  const value = url ?? process.env.DATABASE_URL?.trim() ?? "";
  return value.startsWith("postgresql://") || value.startsWith("postgres://");
}
