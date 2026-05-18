import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/db/prisma";
import { getAppOrigin } from "@/lib/appUrl";
import { EmailSendError, sendVerificationEmail } from "@/lib/email";
import { validateRegistrationEmail } from "@/lib/emailValidation";

const VERIFICATION_TOKEN_BYTES = 32;
export const VERIFICATION_TOKEN_TTL_MINUTES = 15;
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_RESENDS_PER_HOUR = 5;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function buildVerificationUrl(token: string): string {
  const origin = getAppOrigin();
  const params = new URLSearchParams({ token });
  return `${origin}/verify-email?${params.toString()}`;
}

async function countRecentVerificationSends(userId: string): Promise<number> {
  const since = new Date(Date.now() - 60 * 60 * 1000);
  return prisma.emailVerificationToken.count({
    where: { userId, createdAt: { gte: since } },
  });
}

async function latestVerificationSend(userId: string) {
  return prisma.emailVerificationToken.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
}

export type IssueVerificationTokenResult =
  | { sent: true; devLogged?: boolean }
  | { sent: false; reason: "rate_limited" | "already_verified" | "smtp_not_configured"; devLogged?: boolean };

export async function issueVerificationTokenForUser(
  userId: string,
  email: string,
): Promise<IssueVerificationTokenResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { emailVerified: true },
  });
  if (!user || user.emailVerified) {
    return { sent: false, reason: "already_verified" };
  }

  const recentCount = await countRecentVerificationSends(userId);
  if (recentCount >= MAX_RESENDS_PER_HOUR) {
    return { sent: false, reason: "rate_limited" };
  }

  const latest = await latestVerificationSend(userId);
  if (latest) {
    const elapsedMs = Date.now() - latest.createdAt.getTime();
    if (elapsedMs < RESEND_COOLDOWN_SECONDS * 1000) {
      return { sent: false, reason: "rate_limited" };
    }
  }

  const plainToken = randomBytes(VERIFICATION_TOKEN_BYTES).toString("hex");
  const tokenHash = hashToken(plainToken);
  const expiresAt = new Date(
    Date.now() + VERIFICATION_TOKEN_TTL_MINUTES * 60 * 1000,
  );

  await prisma.$transaction([
    prisma.emailVerificationToken.deleteMany({ where: { userId } }),
    prisma.emailVerificationToken.create({
      data: { userId, tokenHash, expiresAt },
    }),
  ]);

  const verifyUrl = buildVerificationUrl(plainToken);
  const result = await sendVerificationEmail({
    to: email,
    verifyUrl,
    expiresMinutes: VERIFICATION_TOKEN_TTL_MINUTES,
  });

  if (!result.sent && result.devLogged) {
    return { sent: false, reason: "smtp_not_configured", devLogged: true };
  }

  return { sent: true };
}

export type ResendVerificationResult =
  | { ok: true; sent: true; devLogged?: boolean }
  | { ok: true; sent: false }
  | { ok: false; error: string; status: number; code?: string };

/**
 * Resend verification email. Does not reveal whether the account exists.
 */
export async function resendVerificationEmail(
  rawEmail: string,
): Promise<ResendVerificationResult> {
  const emailCheck = validateRegistrationEmail(rawEmail);
  if (!emailCheck.ok) {
    return { ok: false, error: emailCheck.error, status: 400, code: emailCheck.code };
  }

  const email = normalizeEmail(rawEmail);
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, password: true, emailVerified: true },
  });

  if (!user || !user.password || user.emailVerified) {
    return { ok: true, sent: false };
  }

  try {
    const result = await issueVerificationTokenForUser(user.id, email);
    if (result.sent) {
      return { ok: true, sent: true };
    }
    if (result.reason === "rate_limited") {
      return {
        ok: false,
        error: "Please wait before requesting another verification email",
        status: 429,
        code: "rate_limited",
      };
    }
    if (result.reason === "smtp_not_configured" && result.devLogged) {
      return { ok: true, sent: true, devLogged: true };
    }
    return { ok: true, sent: false };
  } catch (e) {
    if (e instanceof EmailSendError) {
      throw e;
    }
    console.error("[resend-verification]", e);
    return { ok: false, error: "Could not send verification email", status: 500 };
  }
}

export type VerifyEmailResult =
  | { ok: true; email: string }
  | { ok: false; error: string; status: number };

export async function verifyEmailWithToken(rawToken: string): Promise<VerifyEmailResult> {
  const token = rawToken.trim();
  if (!token) {
    return { ok: false, error: "Verification link is invalid or expired.", status: 400 };
  }

  const tokenHash = hashToken(token);
  const row = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash },
    include: { user: { select: { id: true, email: true, emailVerified: true } } },
  });

  if (!row || row.expiresAt < new Date()) {
    if (row) {
      await prisma.emailVerificationToken
        .delete({ where: { id: row.id } })
        .catch(() => {});
    }
    return { ok: false, error: "Verification link is invalid or expired.", status: 400 };
  }

  if (row.user.emailVerified) {
    await prisma.emailVerificationToken.deleteMany({ where: { userId: row.userId } });
    return { ok: true, email: row.user.email };
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: row.userId },
      data: { emailVerified: new Date() },
    }),
    prisma.emailVerificationToken.deleteMany({ where: { userId: row.userId } }),
  ]);

  return { ok: true, email: row.user.email };
}

export async function isEmailVerificationTokenValid(rawToken: string): Promise<boolean> {
  const token = rawToken.trim();
  if (!token) return false;
  const row = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { expiresAt: true },
  });
  return Boolean(row && row.expiresAt >= new Date());
}

export { EmailSendError };
