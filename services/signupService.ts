import "server-only";
import { hash } from "bcryptjs";
import { prisma } from "@/db/prisma";
import { EmailSendError } from "@/lib/email";
import { validateRegistrationEmail } from "@/lib/emailValidation";
import { ensureSubjectsSeeded } from "./subjectSeed";
import { issueVerificationTokenForUser } from "./emailVerificationService";

export type SignupInput = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export type SignupResult =
  | {
      ok: true;
      message: string;
      hint?: string;
      devVerificationUrlLogged?: boolean;
    }
  | { ok: false; error: string; status: number; code?: string };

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

  const emailCheck = validateRegistrationEmail(email);
  if (!emailCheck.ok) {
    return {
      ok: false,
      error: emailCheck.error,
      status: 400,
      code: emailCheck.code,
    };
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

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true, emailVerified: true, password: true },
  });

  if (existing) {
    if (existing.emailVerified) {
      return {
        ok: false,
        error: "An account with this email already exists",
        status: 409,
        code: "email_exists",
      };
    }
    if (!existing.password) {
      return {
        ok: false,
        error: "An account with this email already exists. Sign in with Google.",
        status: 409,
        code: "oauth_exists",
      };
    }

    await prisma.user.update({
      where: { id: existing.id },
      data: { name, password: passwordHash },
    });

    try {
      const send = await issueVerificationTokenForUser(existing.id, email);
      if (!send.sent) {
        if (send.reason === "rate_limited") {
          return {
            ok: false,
            error: "Please wait before requesting another verification email",
            status: 429,
            code: "rate_limited",
          };
        }
      }
      return {
        ok: true,
        message: "Verification email sent",
        hint:
          send.sent && send.devLogged && process.env.NODE_ENV === "development"
            ? "SMTP is not configured. Check the server terminal for the verification link."
            : "Check your inbox and spam folder for the verification link.",
        devVerificationUrlLogged: send.sent ? send.devLogged : undefined,
      };
    } catch (e) {
      if (e instanceof EmailSendError) {
        throw e;
      }
      console.error(e);
      return { ok: false, error: "Could not send verification email", status: 500 };
    }
  }

  try {
    const user = await prisma.user.create({
      data: {
        email,
        password: passwordHash,
        name,
        emailVerified: null,
      },
    });

    try {
      const send = await issueVerificationTokenForUser(user.id, email);
      if (!send.sent) {
        if (send.reason === "rate_limited") {
          return {
            ok: false,
            error: "Please wait before requesting another verification email",
            status: 429,
            code: "rate_limited",
          };
        }
      }
      return {
        ok: true,
        message: "Verification email sent",
        hint:
          send.sent && send.devLogged && process.env.NODE_ENV === "development"
            ? "SMTP is not configured. Check the server terminal for the verification link."
            : "Check your inbox and spam folder for the verification link.",
        devVerificationUrlLogged: send.sent ? send.devLogged : undefined,
      };
    } catch (e) {
      await prisma.user.delete({ where: { id: user.id } }).catch(() => {});
      if (e instanceof EmailSendError) {
        throw e;
      }
      throw e;
    }
  } catch (e: unknown) {
    const code =
      typeof e === "object" && e !== null && "code" in e
        ? (e as { code?: string }).code
        : undefined;
    if (code === "P2002") {
      return {
        ok: false,
        error: "An account with this email already exists",
        status: 409,
        code: "email_exists",
      };
    }
    console.error(e);
    return { ok: false, error: "Could not create account", status: 500 };
  }
}
