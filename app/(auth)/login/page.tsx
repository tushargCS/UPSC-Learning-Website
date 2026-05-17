import Link from "next/link";
import { LoginForm } from "./LoginForm";
import { AuthCard } from "@/app/components/auth/AuthCard";
import { AuthBackButton } from "@/app/components/auth/AuthBackButton";
import { getAuthPageFlags } from "@/lib/authFlags";
import { parseAuthRedirectFromSearch, withAuthQuery } from "@/lib/safeReturnUrl";

export const metadata = {
  title: "Sign in · UPSC Practice Portal",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    callbackUrl?: string | string[];
    redirect?: string | string[];
    reset?: string | string[];
  }>;
}) {
  const sp = await searchParams;
  const returnPath = parseAuthRedirectFromSearch(sp);
  const { googleEnabled } = getAuthPageFlags();
  const resetSuccess = sp.reset === "success";

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-8 sm:gap-6 sm:py-10">
      <AuthBackButton />
      <AuthCard>
        <h1 className="text-2xl font-semibold text-slate-900">Sign in</h1>
        <p className="mt-1 text-sm text-slate-600">
          Use your email and password, or continue with Google.
        </p>
        {resetSuccess ? (
          <p
            className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            role="status"
          >
            Your password has been updated. Sign in with your new password.
          </p>
        ) : null}
        <div className="mt-8">
          <LoginForm returnPath={returnPath} googleEnabled={googleEnabled} />
        </div>
        <p className="mt-8 text-center text-sm text-slate-600">
          No account?{" "}
          <Link
            href={withAuthQuery("/signup", returnPath)}
            className="font-medium text-primary hover:underline"
          >
            Create one
          </Link>
        </p>
      </AuthCard>
    </div>
  );
}
