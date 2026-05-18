"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { AuthDivider } from "@/app/components/auth/AuthDivider";
import { AuthFormField } from "@/app/components/auth/AuthFormField";
import { GoogleSignInButton } from "@/app/components/auth/GoogleSignInButton";
import { ResendVerificationBlock } from "@/app/components/auth/ResendVerificationBlock";
import { credentialsErrorMessage } from "@/lib/authErrors";
import { postAuthDestination, withAuthQuery } from "@/lib/safeReturnUrl";

type Props = {
  returnPath: string | null;
  googleEnabled: boolean;
};

export function LoginForm({ returnPath, googleEnabled }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNeedsVerification(false);
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });
      if (res?.error) {
        const code = res.code ?? res.error;
        if (code === "email_not_verified") {
          setNeedsVerification(true);
          setError(credentialsErrorMessage("email_not_verified"));
          return;
        }
        setError(credentialsErrorMessage(code ?? undefined));
        return;
      }
      if (res?.ok === false) {
        setError("Sign-in failed. Please try again.");
        return;
      }
      router.replace(postAuthDestination(returnPath));
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const forgotHref = withAuthQuery("/forgot-password", returnPath);

  return (
    <div className="flex flex-col">
      {googleEnabled ? (
        <>
          <GoogleSignInButton returnPath={returnPath} disabled={loading} />
          <AuthDivider />
        </>
      ) : null}

      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-5">
        <AuthFormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          disabled={loading}
        />
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="password" className="text-sm font-medium text-slate-700">
              Password
            </label>
            <Link
              href={forgotHref}
              className="text-sm font-medium text-primary hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            disabled={loading}
            onChange={(e) => setPassword(e.target.value)}
            className="edu-input"
          />
        </div>
        {error ? (
          <p className="text-sm text-rose-600" role="alert">
            {error}
          </p>
        ) : null}
        {needsVerification ? (
          <ResendVerificationBlock email={email.trim().toLowerCase()} compact />
        ) : null}
        <button
          type="submit"
          disabled={loading || !email.trim() || !password}
          className="edu-btn-primary mt-2 w-full text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
