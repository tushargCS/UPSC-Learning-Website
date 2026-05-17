import "server-only";
import { isGoogleOAuthConfigured } from "@/lib/authEnv";

/** Passed from server pages to client auth forms (no secrets). */
export function getAuthPageFlags() {
  return {
    googleEnabled: isGoogleOAuthConfigured(),
  };
}
