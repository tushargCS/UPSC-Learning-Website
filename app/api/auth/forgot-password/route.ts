import { badRequest } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { requestPasswordReset } from "@/services/passwordResetService";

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
    await requestPasswordReset(email);
  } catch (e) {
    console.error("[forgot-password]", e);
  }

  return jsonOk({ ok: true, message: GENERIC_MESSAGE });
}, "[auth/forgot-password POST]");
