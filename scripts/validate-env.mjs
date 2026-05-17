#!/usr/bin/env node
/**
 * Pre-deploy check for required environment variables.
 * Usage: NODE_ENV=production node scripts/validate-env.mjs
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { loadDotEnv } from "./load-dotenv.mjs";

function projectRoot() {
  let dir = path.resolve(process.cwd());
  for (let i = 0; i < 25; i++) {
    if (existsSync(path.join(dir, "package.json"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return path.resolve(process.cwd());
}

function isPostgresUrl(url) {
  return url?.startsWith("postgresql://") || url?.startsWith("postgres://");
}

const root = projectRoot();
loadDotEnv(root);

const isProd = process.env.NODE_ENV === "production";
const errors = [];
const warnings = [];

const authSecret =
  process.env.AUTH_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim();
if (!authSecret || authSecret.length < 32) {
  errors.push("AUTH_SECRET (min 32 chars) is required.");
}

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  errors.push("DATABASE_URL is required.");
} else if (isProd && !isPostgresUrl(databaseUrl)) {
  errors.push("DATABASE_URL must be PostgreSQL in production.");
}

if (isProd && isPostgresUrl(databaseUrl) && !process.env.DIRECT_URL?.trim()) {
  errors.push("DIRECT_URL is required in production for migrations.");
}

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() ||
  process.env.AUTH_URL?.trim() ||
  process.env.NEXTAUTH_URL?.trim();
if (!appUrl && !process.env.VERCEL_URL?.trim()) {
  if (isProd) errors.push("NEXT_PUBLIC_APP_URL is required in production.");
  else warnings.push("NEXT_PUBLIC_APP_URL is not set (OK for local dev).");
}

if (isProd && appUrl && !appUrl.startsWith("https://")) {
  warnings.push("NEXT_PUBLIC_APP_URL should use https:// in production.");
}

if (isProd && process.env.AUTH_TRUST_HOST !== "true") {
  errors.push("AUTH_TRUST_HOST must be true in production.");
}

if (
  !process.env.GOOGLE_CLIENT_ID?.trim() ||
  !process.env.GOOGLE_CLIENT_SECRET?.trim()
) {
  warnings.push("Google OAuth not fully configured.");
}

const hasSmtp =
  process.env.SMTP_HOST?.trim() &&
  process.env.SMTP_PORT?.trim() &&
  process.env.SMTP_USER?.trim() &&
  process.env.SMTP_PASS?.trim() &&
  process.env.EMAIL_FROM?.trim();
if (!hasSmtp) {
  warnings.push("SMTP not fully configured — password reset emails disabled.");
}

console.log(`Environment check (${isProd ? "production" : "development"})`);
console.log(`Project root: ${root}\n`);

if (warnings.length) {
  console.log("Warnings:");
  warnings.forEach((w) => console.log(`  ⚠ ${w}`));
  console.log("");
}

if (errors.length) {
  console.error("Errors:");
  errors.forEach((e) => console.error(`  ✗ ${e}`));
  process.exit(1);
}

console.log("✓ Required variables are present.");
process.exit(0);
