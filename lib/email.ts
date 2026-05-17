import "server-only";
import nodemailer from "nodemailer";
import { getAppName, getAppOrigin } from "@/lib/appUrl";

type SendPasswordResetEmailInput = {
  to: string;
  resetUrl: string;
  expiresMinutes: number;
};

function smtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim(),
  );
}

function createTransport() {
  const host = process.env.SMTP_HOST!.trim();
  const port = Number(process.env.SMTP_PORT?.trim() || "587");
  const secure = process.env.SMTP_SECURE?.trim() === "true" || port === 465;
  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER!.trim(),
      pass: process.env.SMTP_PASS!.trim(),
    },
  });
}

function fromAddress(): string {
  return (
    process.env.EMAIL_FROM?.trim() ||
    process.env.SMTP_USER?.trim() ||
    "noreply@localhost"
  );
}

function buildPasswordResetHtml(input: SendPasswordResetEmailInput): string {
  const appName = getAppName();
  const origin = getAppOrigin();
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:480px;background:#fff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
        <tr><td style="padding:32px 28px;">
          <p style="margin:0 0 8px;font-size:13px;font-weight:600;color:#0d9488;text-transform:uppercase;letter-spacing:0.04em;">${appName}</p>
          <h1 style="margin:0 0 12px;font-size:22px;font-weight:600;color:#0f172a;">Reset your password</h1>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#475569;">
            We received a request to reset the password for your account. This link expires in <strong>${input.expiresMinutes} minutes</strong>.
          </p>
          <a href="${input.resetUrl}" style="display:inline-block;padding:12px 24px;background:#0d9488;color:#fff;text-decoration:none;font-size:15px;font-weight:600;border-radius:10px;">Reset password</a>
          <p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#64748b;">
            If the button does not work, copy and paste this URL into your browser:<br>
            <a href="${input.resetUrl}" style="color:#0d9488;word-break:break-all;">${input.resetUrl}</a>
          </p>
          <p style="margin:24px 0 0;font-size:13px;color:#94a3b8;">
            If you did not request this, you can safely ignore this email.
          </p>
        </td></tr>
      </table>
      <p style="margin:16px 0 0;font-size:12px;color:#94a3b8;">${appName} · ${origin}</p>
    </td></tr>
  </table>
</body>
</html>`;
}

export async function sendPasswordResetEmail(
  input: SendPasswordResetEmailInput,
): Promise<{ sent: boolean; devLogged?: boolean }> {
  const appName = getAppName();
  const subject = `${appName} — Reset your password`;
  const text = [
    `Reset your ${appName} password`,
    "",
    `Open this link (expires in ${input.expiresMinutes} minutes):`,
    input.resetUrl,
    "",
    "If you did not request this, ignore this email.",
  ].join("\n");
  const html = buildPasswordResetHtml(input);

  if (!smtpConfigured()) {
    if (process.env.NODE_ENV === "development") {
      console.info(
        "[email] SMTP not configured — password reset link for",
        input.to,
        ":\n",
        input.resetUrl,
      );
      return { sent: false, devLogged: true };
    }
    console.error("[email] SMTP not configured; cannot send password reset email.");
    return { sent: false };
  }

  const transport = createTransport();
  await transport.sendMail({
    from: fromAddress(),
    to: input.to,
    subject,
    text,
    html,
  });
  return { sent: true };
}
