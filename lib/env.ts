import "server-only";
import { isPostgresDatabaseUrl } from "@/lib/databaseUrl";

export type EnvCheckResult = {
  ok: boolean;
  errors: string[];
  warnings: string[];
};

function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

/** Validates required and recommended environment variables (production). */
export function checkProductionEnv(): EnvCheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const authSecret =
    process.env.AUTH_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim();
  if (!authSecret || authSecret.length < 32) {
    errors.push("AUTH_SECRET must be set (min 32 chars). Generate: openssl rand -base64 32");
  }

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    errors.push("DATABASE_URL must be set.");
  } else if (isProduction() && !isPostgresDatabaseUrl(databaseUrl)) {
    errors.push(
      "DATABASE_URL must be a PostgreSQL connection string in production (Supabase pooled URL).",
    );
  }

  const directUrl = process.env.DIRECT_URL?.trim();
  if (isProduction() && isPostgresDatabaseUrl(databaseUrl) && !directUrl) {
    errors.push(
      "DIRECT_URL must be set in production for Prisma migrations (Supabase direct connection, port 5432).",
    );
  }

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.AUTH_URL?.trim() ||
    process.env.NEXTAUTH_URL?.trim();
  if (!appUrl && !process.env.VERCEL_URL?.trim()) {
    errors.push(
      "NEXT_PUBLIC_APP_URL must be your public HTTPS origin (e.g. https://your-app.vercel.app).",
    );
  } else if (appUrl && !appUrl.startsWith("https://") && isProduction()) {
    warnings.push("NEXT_PUBLIC_APP_URL should use https:// in production.");
  }

  if (process.env.AUTH_TRUST_HOST !== "true" && isProduction()) {
    errors.push("AUTH_TRUST_HOST must be true in production (required on Vercel).");
  }

  const hasGoogle =
    Boolean(process.env.GOOGLE_CLIENT_ID?.trim()) &&
    Boolean(process.env.GOOGLE_CLIENT_SECRET?.trim());
  if (!hasGoogle) {
    warnings.push("Google OAuth is not configured (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).");
  }

  const hasSmtp =
    Boolean(process.env.SMTP_HOST?.trim()) &&
    Boolean(process.env.SMTP_PORT?.trim()) &&
    Boolean(process.env.SMTP_USER?.trim()) &&
    Boolean(process.env.SMTP_PASS?.trim()) &&
    Boolean(process.env.EMAIL_FROM?.trim());
  if (!hasSmtp) {
    warnings.push(
      "SMTP is not fully configured — password reset emails will not send (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM).",
    );
  }

  const hasAi =
    Boolean(process.env.GROQ_API_KEY?.trim()) ||
    Boolean(process.env.GEMINI_API_KEY?.trim()) ||
    Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim());
  if (!hasAi) {
    warnings.push("No AI API key set — AI test generation will be unavailable.");
  }

  return { ok: errors.length === 0, errors, warnings };
}

export function assertProductionEnv(): void {
  if (!isProduction()) return;
  const result = checkProductionEnv();
  if (!result.ok) {
    const msg = ["Production environment misconfigured:", ...result.errors].join("\n");
    throw new Error(msg);
  }
  for (const w of result.warnings) {
    console.warn(`[env] ${w}`);
  }
}
