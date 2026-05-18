import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { compare } from "bcryptjs";
import type { NextAuthConfig } from "next-auth";
import { prisma } from "@/db/prisma";
import {
  ensureAuthEnvLoaded,
  getAuthSecretFromEnv,
  getGoogleClientIdFromEnv,
  getGoogleClientSecretFromEnv,
  isGoogleOAuthConfigured,
} from "@/lib/authEnv";
import {
  EmailNotVerifiedError,
  InvalidCredentialsError,
  OAuthOnlyAccountError,
  UserNotFoundError,
} from "@/lib/authErrors";
import { isEmailVerified } from "@/lib/emailValidation";
import { isValidUserRole, type UserRole } from "@/lib/userRole";

function normalizeRole(value: string | null | undefined): UserRole {
  if (value && isValidUserRole(value)) return value;
  return "user";
}

function createAuthConfig(): NextAuthConfig {
  ensureAuthEnvLoaded();
  const secret = getAuthSecretFromEnv();

  const providers: NextAuthConfig["providers"] = [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const email =
          typeof credentials?.email === "string"
            ? credentials.email.trim().toLowerCase()
            : "";
        const password =
          typeof credentials?.password === "string" ? credentials.password : "";

        if (!email || !password) {
          throw new InvalidCredentialsError();
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
          throw new UserNotFoundError();
        }
        if (!user.password) {
          throw new OAuthOnlyAccountError();
        }

        const valid = await compare(password, user.password);
        if (!valid) {
          throw new InvalidCredentialsError();
        }
        if (!isEmailVerified(user.emailVerified)) {
          throw new EmailNotVerifiedError();
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: normalizeRole(user.role),
        };
      },
    }),
  ];

  if (isGoogleOAuthConfigured()) {
    providers.push(
      Google({
        clientId: getGoogleClientIdFromEnv()!,
        clientSecret: getGoogleClientSecretFromEnv()!,
        allowDangerousEmailAccountLinking: true,
      }),
    );
  }

  const trustHost =
    process.env.AUTH_TRUST_HOST === "true" ||
    process.env.VERCEL === "1" ||
    process.env.NODE_ENV !== "production";

  return {
    adapter: PrismaAdapter(prisma),
    trustHost,
    ...(secret ? { secret } : {}),
    session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
    pages: { signIn: "/login" },
    callbacks: {
      async signIn({ user, account }) {
        if (account?.provider === "google" && user.id) {
          const row = await prisma.user.findUnique({
            where: { id: user.id },
            select: { name: true, emailVerified: true },
          });
          if (row) {
            const data: { name?: string; emailVerified?: Date } = {};
            if (!row.name && user.name) {
              data.name = user.name;
            }
            if (!isEmailVerified(row.emailVerified)) {
              data.emailVerified = new Date();
            }
            if (Object.keys(data).length > 0) {
              await prisma.user.update({
                where: { id: user.id },
                data,
              });
            }
          }
        }
        return true;
      },
      async jwt({ token, user, account }) {
        if (user) {
          token.id = user.id;
          token.sub = user.id;
          token.email = user.email;
          token.name = user.name;
          token.role = normalizeRole(user.role);
        } else if (account?.provider === "google" && token.email) {
          const row = await prisma.user.findUnique({
            where: { email: String(token.email).trim().toLowerCase() },
            select: { id: true, role: true, name: true, email: true },
          });
          if (row) {
            token.sub = row.id;
            token.id = row.id;
            token.role = normalizeRole(row.role);
            token.name = row.name;
            token.email = row.email;
          }
        } else if (token.sub) {
          const row = await prisma.user.findUnique({
            where: { id: token.sub as string },
            select: { role: true },
          });
          token.role = normalizeRole(row?.role);
        }
        return token;
      },
      async session({ session, token }) {
        if (session.user && token.sub) {
          session.user.id = token.sub;
          const row = await prisma.user.findUnique({
            where: { id: token.sub },
            select: { email: true, name: true, role: true },
          });
          if (row) {
            session.user.email = row.email;
            session.user.name = row.name;
            session.user.role = normalizeRole(row.role);
          } else {
            session.user.role = "user";
          }
        }
        return session;
      },
    },
    providers,
  };
}

export const { handlers, auth, signIn, signOut } = NextAuth(() => createAuthConfig());
