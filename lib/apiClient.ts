import { fetchWithTimeout } from "@/lib/fetchWithTimeout";

export type ApiErrorPayload = {
  error?: string;
  code?: string;
  hint?: string;
  details?: string;
};

/** Error thrown when an API request returns a non-OK status. */
export class ApiClientError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly hint?: string;
  readonly details?: string;

  constructor(message: string, status: number, payload?: ApiErrorPayload) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = payload?.code;
    this.hint = payload?.hint;
    this.details = payload?.details;
  }
}

async function parseApiResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  if (!text) return {} as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return {} as T;
  }
}

type ApiFetchOptions = RequestInit & {
  timeoutMs?: number;
};

/**
 * JSON API client with credentials, timeout, and typed errors.
 */
export async function apiFetch<T>(
  url: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const { timeoutMs = 25000, headers, ...init } = options;
  const res = await fetchWithTimeout(
    url,
    {
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(init.body && !(init.body instanceof FormData)
          ? { "Content-Type": "application/json" }
          : {}),
        ...headers,
      },
      ...init,
    },
    timeoutMs,
  );

  const data = await parseApiResponse<T & ApiErrorPayload>(res);

  if (!res.ok) {
    const message =
      (typeof data === "object" && data && "error" in data && data.error) ||
      `Request failed (${res.status})`;
    throw new ApiClientError(String(message), res.status, data as ApiErrorPayload);
  }

  return data as T;
}

/** User-facing message from any client-side error. */
export function getClientErrorMessage(
  e: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (e instanceof ApiClientError) {
    return e.message || fallback;
  }
  if (e instanceof Error) {
    if (e.name === "AbortError") {
      return "Request timed out. Check your connection and try again.";
    }
    return e.message || fallback;
  }
  return fallback;
}

/** Split API error message and optional server hint (for admin panels). */
export function readApiClientError(
  e: unknown,
  fallback: string,
): { message: string; hint: string | null } {
  if (e instanceof ApiClientError) {
    return { message: e.message, hint: e.hint ?? null };
  }
  return { message: getClientErrorMessage(e, fallback), hint: null };
}

/** Network-safe wrapper for async UI handlers. */
export async function runClientAction<T>(
  action: () => Promise<T>,
  onError: (message: string) => void,
): Promise<T | undefined> {
  try {
    return await action();
  } catch (e) {
    onError(getClientErrorMessage(e));
    return undefined;
  }
}
