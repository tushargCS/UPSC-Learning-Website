import "server-only";
import type { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { jsonError } from "@/lib/apiResponse";
import { requireLearnAdmin } from "@/lib/requireSession";

export { requireLearnAdmin } from "@/lib/requireSession";

/**
 * Authoritative admin check for route handlers: session + current DB role.
 * Returns a NextResponse on failure, or the authenticated admin user id on success.
 */
export async function requireLearnAdminApi(): Promise<
  NextResponse | { ok: true; userId: string }
> {
  try {
    const { userId } = await requireLearnAdmin();
    return { ok: true, userId };
  } catch (e) {
    if (e instanceof AppError) {
      return jsonError(e.statusCode, {
        error: e.message,
        ...(e.code ? { code: e.code } : {}),
      });
    }
    throw e;
  }
}
