import { throwIfNotOk } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { resetPasswordWithToken } from "@/services/passwordResetService";

type Body = {
  token?: unknown;
  password?: unknown;
  confirmPassword?: unknown;
};

export const POST = withApiRoute(async (request) => {
  const body = await parseJsonBody<Body>(request);

  const token = typeof body.token === "string" ? body.token : "";
  const password = typeof body.password === "string" ? body.password : "";
  const confirmPassword =
    typeof body.confirmPassword === "string" ? body.confirmPassword : "";

  const result = await resetPasswordWithToken(token, password, confirmPassword);
  throwIfNotOk(result);

  return jsonOk({ ok: true, email: result.email });
}, "[auth/reset-password POST]");
