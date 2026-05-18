import { serviceUnavailable, throwIfNotOk } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { EmailSendError } from "@/lib/email";
import { registerUser } from "@/services/signupService";

export const runtime = "nodejs";

type Body = {
  name?: unknown;
  email?: unknown;
  password?: unknown;
  confirmPassword?: unknown;
};

export const POST = withApiRoute(async (request) => {
  const body = await parseJsonBody<Body>(request);

  const name = typeof body.name === "string" ? body.name : "";
  const email = typeof body.email === "string" ? body.email : "";
  const password = typeof body.password === "string" ? body.password : "";
  const confirmPassword =
    typeof body.confirmPassword === "string" ? body.confirmPassword : "";

  try {
    const result = await registerUser({ name, email, password, confirmPassword });
    throwIfNotOk(result);

    return jsonOk({
      ok: true,
      message: result.message,
      hint: result.hint,
      devVerificationUrlLogged: result.devVerificationUrlLogged,
    });
  } catch (e) {
    if (e instanceof EmailSendError) {
      console.error("[signup] email failed:", e.message, e.cause);
      if (process.env.NODE_ENV === "development") {
        throw serviceUnavailable(e.message);
      }
      throw serviceUnavailable(
        "We could not send the verification email right now. Please try again later.",
      );
    }
    throw e;
  }
}, "[signup POST]");
