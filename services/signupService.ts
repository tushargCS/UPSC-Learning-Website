import "server-only";
import { hash } from "bcryptjs";
import { prisma } from "@/db/prisma";
import { ensureSubjectsSeeded } from "./subjectSeed";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type SignupInput = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export type SignupResult =
  | { ok: true }
  | { ok: false; error: string; status: number };

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function registerUser(input: SignupInput): Promise<SignupResult> {
  await ensureSubjectsSeeded();

  const email = normalizeEmail(input.email);
  const password = input.password;
  const confirmPassword = input.confirmPassword;
  const name = input.name.trim();

  if (!name) {
    return { ok: false, error: "Name is required", status: 400 };
  }
  if (name.length > 120) {
    return { ok: false, error: "Name is too long", status: 400 };
  }
  if (!email) {
    return { ok: false, error: "Email is required", status: 400 };
  }
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: "Invalid email address", status: 400 };
  }
  if (password.length < 8) {
    return {
      ok: false,
      error: "Password must be at least 8 characters",
      status: 400,
    };
  }
  if (password.length > 128) {
    return { ok: false, error: "Password is too long", status: 400 };
  }
  if (password !== confirmPassword) {
    return { ok: false, error: "Passwords do not match", status: 400 };
  }

  const passwordHash = await hash(password, 12);

  try {
    await prisma.user.create({
      data: {
        email,
        password: passwordHash,
        name,
      },
    });
    return { ok: true };
  } catch (e: unknown) {
    const code =
      typeof e === "object" && e !== null && "code" in e
        ? (e as { code?: string }).code
        : undefined;
    if (code === "P2002") {
      return { ok: false, error: "An account with this email already exists", status: 409 };
    }
    console.error(e);
    return { ok: false, error: "Could not create account", status: 500 };
  }
}
