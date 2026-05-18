import { throwIfNotOk } from "@/lib/errors";
import { jsonOk } from "@/lib/apiResponse";
import { withApiRoute } from "@/lib/apiRoute";
import { parseJsonBody } from "@/lib/parseJsonBody";
import { verifyEmailWithToken } from "@/services/emailVerificationService";

export const runtime = "nodejs";

type Body = { token?: unknown };

export const POST = withApiRoute(async (request) => {
  const body = await parseJsonBody<Body>(request);
  const token = typeof body.token === "string" ? body.token : "";
  const result = await verifyEmailWithToken(token);
  throwIfNotOk(result);
  return jsonOk({ ok: true, email: result.email });
}, "[auth/verify-email POST]");
