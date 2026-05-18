#!/usr/bin/env node
/**
 * Verify SMTP settings by sending a test message.
 * Usage: node scripts/test-smtp.mjs you@example.com
 */
import nodemailer from "nodemailer";
import { loadDotEnv } from "./load-dotenv.mjs";
import path from "node:path";
import { existsSync } from "node:fs";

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

const root = projectRoot();
loadDotEnv(root);

const to = process.argv[2]?.trim();
if (!to) {
  console.error("Usage: node scripts/test-smtp.mjs <recipient@email.com>");
  process.exit(1);
}

const host = process.env.SMTP_HOST?.trim();
const user = process.env.SMTP_USER?.trim();
const pass = process.env.SMTP_PASS?.trim();
const port = Number(process.env.SMTP_PORT?.trim() || "587");
const secure = process.env.SMTP_SECURE?.trim() === "true" || port === 465;
const requireTLS =
  process.env.SMTP_REQUIRE_TLS?.trim() === "true" || (!secure && port === 587);
const from =
  process.env.EMAIL_FROM?.trim() || user;

const missing = [];
if (!host) missing.push("SMTP_HOST");
if (!user) missing.push("SMTP_USER");
if (!pass) missing.push("SMTP_PASS");
if (!from) missing.push("EMAIL_FROM or SMTP_USER");

if (missing.length) {
  console.error("Missing:", missing.join(", "));
  process.exit(1);
}

console.log("SMTP config:");
console.log(`  host: ${host}`);
console.log(`  port: ${port}`);
console.log(`  secure: ${secure}`);
console.log(`  requireTLS: ${requireTLS}`);
console.log(`  user: ${user}`);
console.log(`  from: ${from}`);
console.log(`  to: ${to}\n`);

const transport = nodemailer.createTransport({
  host,
  port,
  secure,
  requireTLS,
  auth: { user, pass },
});

try {
  await transport.verify();
  console.log("✓ SMTP connection verified\n");
} catch (e) {
  console.error("✗ SMTP verify failed:", e.message);
  process.exit(1);
}

try {
  const info = await transport.sendMail({
    from,
    to,
    subject: "UPSC Practice Portal — SMTP test",
    text: "If you received this, SMTP is configured correctly.",
  });
  console.log("✓ Test email sent:", info.messageId);
} catch (e) {
  console.error("✗ Send failed:", e.message);
  if (e.response) console.error("  Server:", e.response);
  process.exit(1);
} finally {
  transport.close();
}
