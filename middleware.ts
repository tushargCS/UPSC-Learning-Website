import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

function middlewareSecret(): string | undefined {
  const authKey = ["AUTH", "SECRET"].join("_");
  const legacyKey = ["NEXTAUTH", "SECRET"].join("_");
  const raw =
    process.env[authKey]?.trim() ||
    process.env[legacyKey]?.trim() ||
    "";
  return raw.length > 0 ? raw : undefined;
}

const AUTH_PATHS = new Set([
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
]);

function isAuthPath(pathname: string): boolean {
  return AUTH_PATHS.has(pathname);
}

function isProtectedAppPath(pathname: string): boolean {
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    return true;
  }
  if (pathname === "/test" || pathname.startsWith("/test/")) {
    return true;
  }
  if (pathname === "/practice" || pathname.startsWith("/practice/")) {
    return true;
  }
  return false;
}

function isLearnAdminPath(pathname: string): boolean {
  return (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname.startsWith("/api/admin/")
  );
}

function redirectToLogin(request: NextRequest, pathname: string): NextResponse {
  const login = new URL("/login", request.url);
  login.searchParams.set("redirect", pathname + request.nextUrl.search);
  return NextResponse.redirect(login);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const secret = middlewareSecret();

  if (isLearnAdminPath(pathname)) {
    const isApi = pathname.startsWith("/api/admin/");
    if (!secret) {
      if (isApi) {
        return NextResponse.json(
          { error: "Authentication is not configured on the server." },
          { status: 503 },
        );
      }
      return new NextResponse("Authentication is not configured on the server.", {
        status: 503,
      });
    }

    const token = await getToken({
      req: request,
      secret,
      secureCookie: process.env.NODE_ENV === "production",
    });

    if (!token?.sub) {
      if (isApi) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      return redirectToLogin(request, pathname);
    }

    if (token.role !== "admin") {
      if (isApi) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      return NextResponse.redirect(new URL("/", request.url));
    }

    return NextResponse.next();
  }

  if (!secret) {
    return NextResponse.next();
  }

  const token = await getToken({
    req: request,
    secret,
    secureCookie: process.env.NODE_ENV === "production",
  });

  const isAuthed = Boolean(token?.sub);

  if (isAuthPath(pathname) && isAuthed && pathname !== "/reset-password") {
    const redirectParam = request.nextUrl.searchParams.get("redirect");
    const dest =
      redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//")
        ? redirectParam
        : "/";
    return NextResponse.redirect(new URL(dest, request.url));
  }

  if (isProtectedAppPath(pathname) && !isAuthed) {
    return redirectToLogin(request, pathname);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/signup",
    "/forgot-password",
    "/reset-password",
    "/verify-email",
    "/dashboard",
    "/dashboard/:path*",
    "/test/:path*",
    "/practice",
    "/practice/:path*",
    "/admin",
    "/admin/:path*",
    "/api/admin/:path*",
  ],
};
