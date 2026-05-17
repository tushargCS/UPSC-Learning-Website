import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { ValidationError } from "@/lib/learnAdminValidation";

const SCHEMA_HINT =
  "From the project root run: npm run db:push && npm run db:generate (then npm run db:seed if you want sample data).";

export type ApiErrorBody = {
  error: string;
  code?: string;
  hint?: string;
  details?: string;
};

export function jsonOk<T extends Record<string, unknown>>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function jsonError(status: number, body: ApiErrorBody): NextResponse {
  return NextResponse.json(body, { status });
}

/**
 * Maps AppError, Prisma failures, and unknown errors to consistent JSON responses.
 */
export function handleApiError(e: unknown, logLabel?: string): NextResponse {
  if (e instanceof AppError) {
    return jsonError(e.statusCode, {
      error: e.message,
      ...(e.code ? { code: e.code } : {}),
      ...(e.hint ? { hint: e.hint } : {}),
      ...(e.extras ?? {}),
    });
  }

  if (e instanceof ValidationError) {
    return jsonError(400, { error: e.message, code: "bad_request" });
  }

  if (logLabel) {
    console.error(logLabel, e);
  } else {
    console.error("[api]", e);
  }

  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === "P2021") {
      return jsonError(503, {
        error: "Database schema is missing required tables.",
        code: "schema_missing",
        hint: SCHEMA_HINT,
      });
    }
    if (e.code === "P2022") {
      return jsonError(503, {
        error: "Database schema is out of date (missing columns).",
        code: "schema_outdated",
        hint: "Run: npm run db:push — then restart the server.",
      });
    }
    if (e.code === "P2002") {
      return jsonError(409, {
        error: "A record with this value already exists.",
        code: "unique_constraint",
      });
    }
    if (e.code === "P2025") {
      return jsonError(404, {
        error: "Record not found.",
        code: "not_found",
      });
    }
  }

  const msg = e instanceof Error ? e.message : String(e);
  if (/no such table/i.test(msg)) {
    return jsonError(503, {
      error: "Database table does not exist yet.",
      code: "schema_missing",
      hint: SCHEMA_HINT,
    });
  }

  return jsonError(500, {
    error: "Server error",
    code: "internal_error",
    ...(process.env.NODE_ENV !== "production" && msg
      ? { details: msg.slice(0, 500) }
      : {}),
  });
}
