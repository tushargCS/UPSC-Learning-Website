"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthFormField } from "@/app/components/auth/AuthFormField";
import { withAuthQuery } from "@/lib/safeReturnUrl";
import { apiFetch, getClientErrorMessage } from "@/lib/apiClient";

type Props = { returnPath: string | null };

export function ForgotPasswordForm({ returnPath }: Props) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loginHref = withAuthQuery("/login", returnPath);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const data = await apiFetch<{
        message?: string;
        hint?: string;
        devResetUrlLogged?: boolean;
      }>("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const base =
        data.message ?? "If an account exists for that email, a reset link has been sent.";
      setMessage(data.hint ? `${base}\n\n${data.hint}` : base);
    } catch (e) {
      setError(getClientErrorMessage(e, "Something went wrong. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-5">
        <AuthFormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          disabled={loading || Boolean(message)}
        />
        {error ? (
          <p className="text-sm text-rose-600" role="alert">
            {error}
          </p>
        ) : null}
        {message ? (
          <p
            className="whitespace-pre-line rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            role="status"
          >
            {message}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={loading || !email.trim() || Boolean(message)}
          className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Sending…" : "Send reset link"}
        </button>
      </form>
      <p className="text-center text-sm text-slate-600">
        <Link href={loginHref} className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
