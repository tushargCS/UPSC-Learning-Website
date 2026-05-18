import { AppError, badRequest, serviceUnavailable } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { EMAIL_FORMAT_RE } from "@/lib/emailValidation";
import {
  EmailSendError,
  resendVerificationEmail,
} from "@/services/emailVerificationService";

export const runtime = "nodejs";

const GENERIC_MESSAGE =
  "If an unverified account exists for that email, a verification link has been sent.";

export const POST = withApiRoute(async (request) => {
  const body = await parseJsonBody<{ email?: unknown }>(request);

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!email || !EMAIL_FORMAT_RE.test(email)) {
    throw badRequest("Enter a valid email address");
  }

  try {
    const result = await resendVerificationEmail(email);

    if (!result.ok) {
      throw new AppError(result.error, result.status, { code: result.code });
    }

    if (result.sent && result.devLogged) {
      return jsonOk({
        ok: true,
        message: GENERIC_MESSAGE,
        devVerificationUrlLogged: true,
        hint:
          "SMTP is not configured. Check the server terminal for the verification link.",
      });
    }

    return jsonOk({ ok: true, message: GENERIC_MESSAGE });
  } catch (e) {
    if (e instanceof EmailSendError) {
      console.error("[resend-verification] email failed:", e.message, e.cause);
      if (process.env.NODE_ENV === "development") {
        throw serviceUnavailable(e.message);
      }
      throw serviceUnavailable(
        "We could not send the verification email right now. Please try again later.",
      );
    }
    throw e;
  }
}, "[auth/resend-verification POST]");
