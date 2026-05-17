import { ResetPasswordForm } from "./ResetPasswordForm";
import { AuthCard } from "@/app/components/auth/AuthCard";
import { AuthBackButton } from "@/app/components/auth/AuthBackButton";
import { isPasswordResetTokenValid } from "@/services/passwordResetService";
import { parseAuthRedirectFromSearch } from "@/lib/safeReturnUrl";

export const metadata = {
  title: "Reset password · UPSC Practice Portal",
};

export default async function ResetPasswordPage({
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
  const tokenValid = token ? await isPasswordResetTokenValid(token) : false;

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-8 sm:gap-6 sm:py-10">
      <AuthBackButton />
      <AuthCard>
        <h1 className="text-2xl font-semibold text-slate-900">Reset password</h1>
        <p className="mt-1 text-sm text-slate-600">Choose a new password for your account.</p>
        <div className="mt-8">
          <ResetPasswordForm
            token={token}
            tokenValid={tokenValid}
            returnPath={returnPath}
          />
        </div>
      </AuthCard>
    </div>
  );
}
