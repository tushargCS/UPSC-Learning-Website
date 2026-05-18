import { badRequest, serviceUnavailable } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import {
  EmailSendError,
  requestPasswordReset,
} from "@/services/passwordResetService";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const GENERIC_MESSAGE =
  "If an account exists for that email, a reset link has been sent.";

export const POST = withApiRoute(async (request) => {
  const body = await parseJsonBody<{ email?: unknown }>(request);

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!email || !EMAIL_RE.test(email)) {
    throw badRequest("Enter a valid email address");
  }

  try {
    const result = await requestPasswordReset(email);

    if (result.sent) {
      return jsonOk({ ok: true, message: GENERIC_MESSAGE });
    }

    if (result.reason === "oauth_only") {
      return jsonOk({
        ok: true,
        message: GENERIC_MESSAGE,
        hint:
          process.env.NODE_ENV === "development"
            ? "This account uses Google sign-in only (no password). Sign in with Google instead."
            : undefined,
      });
    }

    if (result.reason === "smtp_not_configured" && result.devLogged) {
      return jsonOk({
        ok: true,
        message: GENERIC_MESSAGE,
        devResetUrlLogged: true,
        hint:
          "SMTP is not configured. Check the server terminal for the reset link, or set SMTP_* in .env.",
      });
    }

    return jsonOk({ ok: true, message: GENERIC_MESSAGE });
  } catch (e) {
    if (e instanceof EmailSendError) {
      console.error("[forgot-password] email failed:", e.message, e.cause);
      if (process.env.NODE_ENV === "development") {
        throw serviceUnavailable(e.message);
      }
      throw serviceUnavailable(
        "We could not send the reset email right now. Please try again later or contact support.",
      );
    }
    console.error("[forgot-password]", e);
    throw serviceUnavailable("Something went wrong. Please try again later.");
  }
}, "[auth/forgot-password POST]");
