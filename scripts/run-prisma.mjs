#!/usr/bin/env node
/**
 * Runs Prisma CLI with DATABASE_URL / DIRECT_URL from .env or the shell.
 * For Supabase: set pooled DATABASE_URL and direct DIRECT_URL in .env or Vercel.
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { loadDotEnv } from "./load-dotenv.mjs";

function projectRoot() {
  let dir = path.resolve(process.cwd());
  for (let i = 0; i < 25; i++) {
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

const root = projectRoot();
loadDotEnv(root);

const databaseUrl = process.env.DATABASE_URL?.trim();
const directUrl = process.env.DIRECT_URL?.trim();

if (!databaseUrl) {
  console.error(
    "DATABASE_URL is not set. Add it to .env in the project root (see .env.example).",
  );
  process.exit(1);
}

const prismaArgs = process.argv.slice(2);
if (prismaArgs.length === 0) {
  console.error("Usage: node scripts/run-prisma.mjs <prisma args…>  e.g. migrate deploy");
  process.exit(1);
}

const env = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  DIRECT_URL: directUrl || databaseUrl,
};

const result = spawnSync("npx", ["prisma", ...prismaArgs], {
  stdio: "inherit",
  cwd: root,
  env,
});

process.exit(result.status === null ? 1 : result.status);
