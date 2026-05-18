"use client";

import { useState } from "react";
import { apiFetch, getClientErrorMessage } from "@/lib/apiClient";

type Props = {
  email: string;
  disabled?: boolean;
  compact?: boolean;
};

export function ResendVerificationBlock({ email, disabled, compact }: Props) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleResend = async () => {
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const data = await apiFetch<{
        message?: string;
        hint?: string;
        devVerificationUrlLogged?: boolean;
      }>("/api/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const base =
        data.message ??
        "If an unverified account exists for that email, a verification link has been sent.";
      setMessage(data.hint ? `${base}\n\n${data.hint}` : base);
    } catch (e) {
      setError(getClientErrorMessage(e, "Could not resend verification email."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={compact ? "flex flex-col gap-2" : "flex flex-col gap-3"}>
      <button
        type="button"
        onClick={() => void handleResend()}
        disabled={disabled || loading || !email.trim() || Boolean(message)}
        className="text-sm font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Sending…" : "Resend verification email"}
      </button>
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
    </div>
  );
}
