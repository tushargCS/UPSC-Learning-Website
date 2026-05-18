import "server-only";
import { getAppName, getAppOrigin } from "@/lib/appUrl";
import {
  createSmtpTransport,
  smtpConfigured,
  smtpFromAddress,
} from "@/lib/smtp";

type SendPasswordResetEmailInput = {
  to: string;
  resetUrl: string;
  expiresMinutes: number;
};

type SendVerificationEmailInput = {
  to: string;
  verifyUrl: string;
  expiresMinutes: number;
};

export class EmailSendError extends Error {
  readonly code = "EMAIL_SEND_FAILED";

  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "EmailSendError";
  }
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

function formatSmtpError(err: unknown): string {
  if (err && typeof err === "object") {
    const e = err as { code?: string; response?: string; responseCode?: number };
    const parts = [
      e.code,
      e.responseCode ? String(e.responseCode) : "",
      e.response?.trim(),
    ].filter(Boolean);
    if (parts.length) return parts.join(" — ");
  }
  if (err instanceof Error) return err.message;
  return "Unknown SMTP error";
}

function buildVerificationHtml(input: SendVerificationEmailInput): string {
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
          <h1 style="margin:0 0 12px;font-size:22px;font-weight:600;color:#0f172a;">Verify your email</h1>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#475569;">
            Thanks for signing up. Confirm your email address to activate your account. This link expires in <strong>${input.expiresMinutes} minutes</strong>.
          </p>
          <a href="${input.verifyUrl}" style="display:inline-block;padding:12px 24px;background:#0d9488;color:#fff;text-decoration:none;font-size:15px;font-weight:600;border-radius:10px;">Verify email</a>
          <p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#64748b;">
            If the button does not work, copy and paste this URL into your browser:<br>
            <a href="${input.verifyUrl}" style="color:#0d9488;word-break:break-all;">${input.verifyUrl}</a>
          </p>
          <p style="margin:24px 0 0;font-size:13px;color:#94a3b8;">
            If you did not create an account, you can safely ignore this email.
          </p>
        </td></tr>
      </table>
      <p style="margin:16px 0 0;font-size:12px;color:#94a3b8;">${appName} · ${origin}</p>
    </td></tr>
  </table>
</body>
</html>`;
}

async function sendTransactionalEmail(input: {
  to: string;
  subject: string;
  text: string;
  html: string;
  devLogLabel: string;
  devLogUrl: string;
}): Promise<{ sent: boolean; devLogged?: boolean }> {
  if (!smtpConfigured()) {
    if (process.env.NODE_ENV === "development") {
      console.info(
        `[email] SMTP not configured — ${input.devLogLabel} for`,
        input.to,
        ":\n",
        input.devLogUrl,
      );
      return { sent: false, devLogged: true };
    }
    throw new EmailSendError(
      "SMTP is not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASS, and EMAIL_FROM.",
    );
  }

  const transport = createSmtpTransport();
  const from = smtpFromAddress();

  try {
    await transport.sendMail({
      from,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });
    return { sent: true };
  } catch (err) {
    const detail = formatSmtpError(err);
    console.error(`[email] ${input.devLogLabel} send failed:`, detail, err);
    throw new EmailSendError(
      `Could not send email (${detail}). Check SMTP credentials, port, and EMAIL_FROM.`,
      { cause: err },
    );
  } finally {
    transport.close();
  }
}

export async function sendVerificationEmail(
  input: SendVerificationEmailInput,
): Promise<{ sent: boolean; devLogged?: boolean }> {
  const appName = getAppName();
  const subject = `${appName} — Verify your email`;
  const text = [
    `Verify your ${appName} email`,
    "",
    `Open this link (expires in ${input.expiresMinutes} minutes):`,
    input.verifyUrl,
    "",
    "If you did not create an account, ignore this email.",
  ].join("\n");

  return sendTransactionalEmail({
    to: input.to,
    subject,
    text,
    html: buildVerificationHtml(input),
    devLogLabel: "verification link",
    devLogUrl: input.verifyUrl,
  });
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

  return sendTransactionalEmail({
    to: input.to,
    subject,
    text,
    html,
    devLogLabel: "password reset link",
    devLogUrl: input.resetUrl,
  });
}
