import { badRequest } from "@/lib/errors";

/** Parse JSON request body; throws badRequest on invalid JSON. */
export async function parseJsonBody<T = unknown>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw badRequest("Invalid JSON");
  }
}
