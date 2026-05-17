import { loadEnvConfig } from "@next/env";
import fs from "fs";
import path from "path";

function findProjectRoot(): string {
  let dir = path.resolve(process.cwd());
  for (let i = 0; i < 20; i++) {
    if (fs.existsSync(path.join(dir, "package.json"))) {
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

let loaded = false;

/**
 * Merges repo-root `.env*` into `process.env` before Auth.js reads secrets.
 * Uses dynamic `process.env[...]` keys in callers so Next does not inline `undefined`.
 */
export function ensureAuthEnvLoaded(): void {
  if (loaded) return;
  loaded = true;
  const dev = process.env.NODE_ENV === "development";
  loadEnvConfig(findProjectRoot(), dev);
}

/** Bracket / concat keys avoid compile-time `process.env.AUTH_SECRET` → `undefined` inlining. */
export function getAuthSecretFromEnv(): string | undefined {
  ensureAuthEnvLoaded();
  const authKey = ["AUTH", "SECRET"].join("_");
  const legacyKey = ["NEXTAUTH", "SECRET"].join("_");
  const raw =
    process.env[authKey]?.trim() ||
    process.env[legacyKey]?.trim() ||
    "";
  return raw.length > 0 ? raw : undefined;
}

export function getGoogleClientIdFromEnv(): string | undefined {
  ensureAuthEnvLoaded();
  const raw = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
  return raw.length > 0 ? raw : undefined;
}

export function getGoogleClientSecretFromEnv(): string | undefined {
  ensureAuthEnvLoaded();
  const raw = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
  return raw.length > 0 ? raw : undefined;
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(getGoogleClientIdFromEnv() && getGoogleClientSecretFromEnv());
}
