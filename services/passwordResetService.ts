import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { hash } from "bcryptjs";
import { prisma } from "@/db/prisma";
import { getAppOrigin } from "@/lib/appUrl";
import { EmailSendError, sendPasswordResetEmail } from "@/lib/email";

const RESET_TOKEN_BYTES = 32;
export const RESET_TOKEN_TTL_MINUTES = 20;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function buildResetUrl(token: string): string {
  const origin = getAppOrigin();
  const params = new URLSearchParams({ token });
  return `${origin}/reset-password?${params.toString()}`;
}

export type PasswordResetRequestResult =
  | { sent: true }
  | { sent: false; reason: "unknown_email" }
  | { sent: false; reason: "oauth_only"; devLogged?: boolean }
  | { sent: false; reason: "smtp_not_configured"; devLogged?: boolean };

/**
 * Request a password reset. Does not reveal whether the email exists in API responses.
 */
export async function requestPasswordReset(
  rawEmail: string,
): Promise<PasswordResetRequestResult> {
  const email = normalizeEmail(rawEmail);
  if (!email) return { sent: false, reason: "unknown_email" };

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return { sent: false, reason: "unknown_email" };

  if (!user.password) {
    return { sent: false, reason: "oauth_only" };
  }

  const plainToken = randomBytes(RESET_TOKEN_BYTES).toString("hex");
  const tokenHash = hashToken(plainToken);
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);

  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
    prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt },
    }),
  ]);

  const resetUrl = buildResetUrl(plainToken);
  const result = await sendPasswordResetEmail({
    to: email,
    resetUrl,
    expiresMinutes: RESET_TOKEN_TTL_MINUTES,
  });

  if (!result.sent && result.devLogged) {
    return { sent: false, reason: "smtp_not_configured", devLogged: true };
  }

  return { sent: true };
}

export type ResetPasswordResult =
  | { ok: true; email: string }
  | { ok: false; error: string; status: number };

export async function resetPasswordWithToken(
  rawToken: string,
  newPassword: string,
  confirmPassword: string,
): Promise<ResetPasswordResult> {
  const token = rawToken.trim();
  if (!token) {
    return { ok: false, error: "Reset link is invalid or expired.", status: 400 };
  }
  if (newPassword.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters", status: 400 };
  }
  if (newPassword.length > 128) {
    return { ok: false, error: "Password is too long", status: 400 };
  }
  if (newPassword !== confirmPassword) {
    return { ok: false, error: "Passwords do not match", status: 400 };
  }

  const tokenHash = hashToken(token);
  const row = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: { select: { id: true } } },
  });

  if (!row || row.expiresAt < new Date()) {
    if (row) {
      await prisma.passwordResetToken.delete({ where: { id: row.id } }).catch(() => {});
    }
    return { ok: false, error: "Reset link is invalid or expired.", status: 400 };
  }

  const passwordHash = await hash(newPassword, 12);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: row.userId },
      data: { password: passwordHash },
    }),
    prisma.passwordResetToken.deleteMany({ where: { userId: row.userId } }),
  ]);

  const email = (
    await prisma.user.findUnique({
      where: { id: row.userId },
      select: { email: true },
    })
  )?.email;

  if (!email) {
    return { ok: false, error: "Could not reset password", status: 500 };
  }

  return { ok: true, email };
}

export async function isPasswordResetTokenValid(rawToken: string): Promise<boolean> {
  const token = rawToken.trim();
  if (!token) return false;
  const row = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { expiresAt: true },
  });
  return Boolean(row && row.expiresAt >= new Date());
}

export { EmailSendError };
