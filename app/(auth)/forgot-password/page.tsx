import { ForgotPasswordForm } from "./ForgotPasswordForm";
import { AuthCard } from "@/app/components/auth/AuthCard";
import { AuthBackButton } from "@/app/components/auth/AuthBackButton";
import { parseAuthRedirectFromSearch } from "@/lib/safeReturnUrl";

export const metadata = {
  title: "Forgot password · UPSC Practice Portal",
};

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string | string[]; redirect?: string | string[] }>;
}) {
  const sp = await searchParams;
  const returnPath = parseAuthRedirectFromSearch(sp);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-8 sm:gap-6 sm:py-10">
      <AuthBackButton />
      <AuthCard>
        <h1 className="text-2xl font-semibold text-slate-900">Forgot password</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter your email and we will send you a link to reset your password.
        </p>
        <div className="mt-8">
          <ForgotPasswordForm returnPath={returnPath} />
        </div>
      </AuthCard>
    </div>
  );
}
