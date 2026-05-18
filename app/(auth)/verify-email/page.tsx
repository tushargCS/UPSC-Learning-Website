import Link from "next/link";
import { AuthCard } from "@/app/components/auth/AuthCard";
import { AuthBackButton } from "@/app/components/auth/AuthBackButton";
import { verifyEmailWithToken } from "@/services/emailVerificationService";
import { withAuthQuery, parseAuthRedirectFromSearch } from "@/lib/safeReturnUrl";

export const metadata = {
  title: "Verify email · UPSC Practice Portal",
};

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string | string[];
    callbackUrl?: string | string[];
    redirect?: string | string[];
  }>;
}) {
  const sp = await searchParams;
  const returnPath = parseAuthRedirectFromSearch(sp);
  const rawToken = sp.token;
  const token =
    typeof rawToken === "string" ? rawToken : Array.isArray(rawToken) ? rawToken[0] ?? "" : "";

  let verified = false;
  let error: string | null = null;
  let email: string | null = null;

  if (token) {
    const result = await verifyEmailWithToken(token);
    if (result.ok) {
      verified = true;
      email = result.email;
    } else {
      error = result.error;
    }
  }

  const loginHref = withAuthQuery("/login", returnPath);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-8 sm:gap-6 sm:py-10">
      <AuthBackButton />
      <AuthCard>
        <h1 className="text-2xl font-semibold text-slate-900">Verify email</h1>
        {!token ? (
          <div className="mt-6 flex flex-col gap-4">
            <p className="text-sm text-slate-600">
              Open the verification link from your email, or sign in after you have verified.
            </p>
            <Link
              href={loginHref}
              className="text-center text-sm font-medium text-primary hover:underline"
            >
              Go to sign in
            </Link>
          </div>
        ) : verified ? (
          <div className="mt-6 flex flex-col gap-4">
            <p
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
              role="status"
            >
              Your email{email ? ` (${email})` : ""} has been verified. You can sign in now.
            </p>
            <Link
              href={loginHref}
              className="edu-btn-primary w-full text-center text-sm font-semibold"
            >
              Sign in
            </Link>
          </div>
        ) : (
          <div className="mt-6 flex flex-col gap-4">
            <p className="text-sm text-rose-600" role="alert">
              {error ?? "This verification link is invalid or has expired."}
            </p>
            <p className="text-sm text-slate-600">
              Request a new link from the sign-up page or sign-in page after entering your email.
            </p>
            <Link
              href={withAuthQuery("/signup", returnPath)}
              className="text-center text-sm font-medium text-primary hover:underline"
            >
              Back to sign up
            </Link>
            <Link href={loginHref} className="text-center text-sm text-slate-600 hover:underline">
              Go to sign in
            </Link>
          </div>
        )}
      </AuthCard>
    </div>
  );
}
