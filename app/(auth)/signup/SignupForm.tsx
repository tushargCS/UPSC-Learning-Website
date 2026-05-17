"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { AuthDivider } from "@/app/components/auth/AuthDivider";
import { AuthFormField } from "@/app/components/auth/AuthFormField";
import { GoogleSignInButton } from "@/app/components/auth/GoogleSignInButton";
import { postAuthDestination } from "@/lib/safeReturnUrl";
import { apiFetch, getClientErrorMessage } from "@/lib/apiClient";

type SignupFormProps = {
  returnPath: string | null;
  googleEnabled: boolean;
};

export function SignupForm({ returnPath, googleEnabled }: SignupFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const validateClient = (): boolean => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "Name is required";
    if (!email.trim()) next.email = "Email is required";
    if (password.length < 8) next.password = "Use at least 8 characters";
    if (password !== confirmPassword) next.confirmPassword = "Passwords do not match";
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validateClient()) return;

    setLoading(true);
    try {
      await apiFetch("/api/signup", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          confirmPassword,
        }),
      });
      const sign = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });
      if (sign?.error) {
        setError("Account created but sign-in failed. Try logging in.");
        return;
      }
      router.replace(postAuthDestination(returnPath));
      router.refresh();
    } catch (e) {
      setError(getClientErrorMessage(e, "Could not create account."));
    } finally {
      setLoading(false);
    }
  };

  const canSubmit =
    name.trim().length > 0 &&
    email.trim().length > 0 &&
    password.length >= 8 &&
    confirmPassword.length >= 8 &&
    password === confirmPassword;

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
          id="name"
          label="Name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={setName}
          error={fieldErrors.name}
          disabled={loading}
        />
        <AuthFormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          error={fieldErrors.email}
          disabled={loading}
        />
        <AuthFormField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={setPassword}
          error={fieldErrors.password}
          disabled={loading}
        />
        <AuthFormField
          id="confirmPassword"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          error={fieldErrors.confirmPassword}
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
          className="mt-2 w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Creating account…" : "Sign up"}
        </button>
      </form>
    </div>
  );
}
