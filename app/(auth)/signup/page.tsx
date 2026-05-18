import Link from "next/link";
import { SignupForm } from "./SignupForm";
import { AuthCard } from "@/app/components/auth/AuthCard";
import { AuthBackButton } from "@/app/components/auth/AuthBackButton";
import { getAuthPageFlags } from "@/lib/authFlags";
import { parseAuthRedirectFromSearch, withAuthQuery } from "@/lib/safeReturnUrl";

export const metadata = {
  title: "Create account · UPSC Practice Portal",
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string | string[]; redirect?: string | string[] }>;
}) {
  const sp = await searchParams;
  const returnPath = parseAuthRedirectFromSearch(sp);
  const { googleEnabled } = getAuthPageFlags();

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-8 sm:gap-6 sm:py-10">
      <AuthBackButton />
      <AuthCard>
        <h1 className="text-2xl font-semibold text-slate-900">Create account</h1>
        <p className="mt-1 text-sm text-slate-600">
          Sign up to save practice and test progress. We will email you a verification link to
          activate your account.
        </p>
        <div className="mt-8">
          <SignupForm returnPath={returnPath} googleEnabled={googleEnabled} />
        </div>
        <p className="mt-8 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link
            href={withAuthQuery("/login", returnPath)}
            className="font-medium text-primary hover:underline"
          >
            Sign in
          </Link>
        </p>
      </AuthCard>
    </div>
  );
}
