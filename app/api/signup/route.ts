import { throwIfNotOk } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { registerUser } from "@/services/signupService";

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

  const result = await registerUser({ name, email, password, confirmPassword });
  throwIfNotOk(result);

  return jsonOk({ ok: true });
}, "[signup POST]");
