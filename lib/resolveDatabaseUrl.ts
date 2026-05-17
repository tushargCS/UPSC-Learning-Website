import path from "node:path";
import { existsSync, mkdirSync } from "node:fs";
import { getPrismaDatabaseUrl } from "@/lib/databaseUrl";

/**
 * Find the app root (directory containing package.json) starting from cwd.
 */
export function resolveProjectRoot(): string {
  let dir = path.resolve(process.cwd());
  for (let i = 0; i < 20; i++) {
    if (existsSync(path.join(dir, "package.json"))) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      break;
    }
    dir = parent;
  }
  return path.resolve(process.cwd());
}

/**
 * Resolve DATABASE_URL for Prisma Client.
 * - PostgreSQL: pooled URL with optional serverless `connection_limit`
 * - SQLite (local only): absolute `file:` path under project root
 */
export function resolveDatabaseUrlFromEnv(): string | undefined {
  const postgres = getPrismaDatabaseUrl();
  if (postgres && !postgres.startsWith("file:")) {
    return postgres;
  }

  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) return undefined;

  if (!raw.startsWith("file:")) {
    return raw;
  }

  const withoutScheme = raw.slice("file:".length);
  const normalized =
    withoutScheme.startsWith("./") || withoutScheme.startsWith("../")
      ? path.resolve(resolveProjectRoot(), withoutScheme)
      : path.isAbsolute(withoutScheme)
        ? withoutScheme
        : path.resolve(resolveProjectRoot(), withoutScheme);

  if (normalized && !normalized.includes("://")) {
    const parent = path.dirname(normalized);
    if (parent && !existsSync(parent)) {
      mkdirSync(parent, { recursive: true });
    }
  }

  return `file:${normalized}`;
}
