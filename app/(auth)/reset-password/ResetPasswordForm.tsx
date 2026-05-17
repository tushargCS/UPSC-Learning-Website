"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { AuthFormField } from "@/app/components/auth/AuthFormField";
import { postAuthDestination, withAuthQuery } from "@/lib/safeReturnUrl";
import { apiFetch, getClientErrorMessage } from "@/lib/apiClient";

type Props = {
  token: string;
  tokenValid: boolean;
  returnPath: string | null;
};

export function ResetPasswordForm({ token, tokenValid, returnPath }: Props) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loginHref = withAuthQuery("/login", returnPath);

  if (!tokenValid) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-rose-600" role="alert">
          This reset link is invalid or has expired. Request a new one from the sign-in page.
        </p>
        <Link
          href={withAuthQuery("/forgot-password", returnPath)}
          className="text-center text-sm font-medium text-primary hover:underline"
        >
          Request a new link
        </Link>
        <Link href={loginHref} className="text-center text-sm text-slate-600 hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const data = await apiFetch<{ email?: string }>("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password, confirmPassword }),
      });

      if (data.email) {
        const sign = await signIn("credentials", {
          email: data.email,
          password,
          redirect: false,
        });
        if (!sign?.error) {
          router.replace(postAuthDestination(returnPath));
          router.refresh();
          return;
        }
      }

      router.replace(loginHref);
      router.refresh();
    } catch (e) {
      setError(getClientErrorMessage(e, "Could not reset password."));
    } finally {
      setLoading(false);
    }
  };

  const canSubmit =
    password.length >= 8 && confirmPassword.length >= 8 && password === confirmPassword;

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-5">
      <AuthFormField
        id="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={setPassword}
        disabled={loading}
      />
      <AuthFormField
        id="confirmPassword"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        value={confirmPassword}
        onChange={setConfirmPassword}
        disabled={loading}
      />
      {error ? (
        <p className="text-sm text-rose-600" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={loading || !canSubmit}
        className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Updating…" : "Update password"}
      </button>
      <p className="text-center text-sm text-slate-600">
        <Link href={loginHref} className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
