import "server-only";
import nodemailer from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";
import { ensureAuthEnvLoaded } from "@/lib/authEnv";

export type SmtpConfigStatus = {
  configured: boolean;
  host?: string;
  port?: number;
  secure?: boolean;
  from?: string;
  missing: string[];
};

function readSmtpEnv() {
  ensureAuthEnvLoaded();
  return {
    host: process.env.SMTP_HOST?.trim() ?? "",
    port: Number(process.env.SMTP_PORT?.trim() || "587"),
    secureFlag: process.env.SMTP_SECURE?.trim(),
    user: process.env.SMTP_USER?.trim() ?? "",
    pass: process.env.SMTP_PASS?.trim() ?? "",
    from:
      process.env.EMAIL_FROM?.trim() ||
      process.env.SMTP_USER?.trim() ||
      "",
  };
}

export function getSmtpConfigStatus(): SmtpConfigStatus {
  const { host, port, secureFlag, user, pass, from } = readSmtpEnv();
  const missing: string[] = [];
  if (!host) missing.push("SMTP_HOST");
  if (!user) missing.push("SMTP_USER");
  if (!pass) missing.push("SMTP_PASS");
  if (!from) missing.push("EMAIL_FROM or SMTP_USER");
  if (!Number.isFinite(port) || port <= 0) missing.push("SMTP_PORT");

  const secure = secureFlag === "true" || port === 465;
  return {
    configured: missing.length === 0,
    host: host || undefined,
    port,
    secure,
    from: from || undefined,
    missing,
  };
}

export function smtpConfigured(): boolean {
  return getSmtpConfigStatus().configured;
}

/** Nodemailer transport tuned for common providers (Gmail, Brevo, SendGrid, etc.). */
export function createSmtpTransport() {
  const { host, port, secureFlag, user, pass } = readSmtpEnv();
  if (!host || !user || !pass) {
    throw new Error("SMTP is not configured (SMTP_HOST, SMTP_USER, SMTP_PASS).");
  }

  const secure = secureFlag === "true" || port === 465;
  const requireTLS =
    process.env.SMTP_REQUIRE_TLS?.trim() === "true" ||
    (!secure && port === 587);

  const options: SMTPTransport.Options = {
    host,
    port,
    secure,
    requireTLS,
    auth: { user, pass },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  };

  if (process.env.SMTP_TLS_REJECT_UNAUTHORIZED?.trim() === "false") {
    options.tls = { rejectUnauthorized: false };
  }

  return nodemailer.createTransport(options);
}

export function smtpFromAddress(): string {
  const { from } = readSmtpEnv();
  if (!from) {
    throw new Error("EMAIL_FROM or SMTP_USER must be set for the sender address.");
  }
  return from;
}
