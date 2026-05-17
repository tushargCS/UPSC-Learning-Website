/** Typed application error mapped to HTTP responses in API routes. */
export class AppError extends Error {
  readonly statusCode: number;
  readonly code?: string;
  readonly hint?: string;
  readonly extras?: Record<string, unknown>;

  constructor(
    message: string,
    statusCode = 400,
    options?: { code?: string; hint?: string; extras?: Record<string, unknown> },
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = options?.code;
    this.hint = options?.hint;
    this.extras = options?.extras;
  }
}

export function badRequest(message: string, hint?: string): AppError {
  return new AppError(message, 400, { code: "bad_request", hint });
}

export function unauthorized(message = "Unauthorized"): AppError {
  return new AppError(message, 401, { code: "unauthorized" });
}

export function forbidden(message = "Forbidden"): AppError {
  return new AppError(message, 403, { code: "forbidden" });
}

export function notFound(message = "Not found"): AppError {
  return new AppError(message, 404, { code: "not_found" });
}

export function conflict(message: string): AppError {
  return new AppError(message, 409, { code: "conflict" });
}

export function serviceUnavailable(
  message: string,
  options?: { hint?: string; extras?: Record<string, unknown> },
): AppError {
  return new AppError(message, 503, {
    code: "service_unavailable",
    hint: options?.hint,
    extras: options?.extras,
  });
}

export function internalError(message = "Server error"): AppError {
  return new AppError(message, 500, { code: "internal_error" });
}

/** Unwrap `{ ok: false, error }` service results into thrown AppError. */
export function throwIfNotOk<T extends { ok: boolean; error?: string; status?: number }>(
  result: T,
  defaultStatus = 400,
): asserts result is T & { ok: true } {
  if (!result.ok) {
    throw new AppError(result.error ?? "Operation failed", result.status ?? defaultStatus);
  }
}

/** @deprecated Use throwIfNotOk */
export const assertServiceOk = throwIfNotOk;
