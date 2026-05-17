"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { isImmersiveRoute } from "@/lib/routeLayout";
import { withAuthQuery } from "@/lib/safeReturnUrl";

function userInitials(name: string | null | undefined, email: string | null | undefined) {
  const n = name?.trim();
  if (n) {
    const parts = n.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
    }
    return (parts[0]?.slice(0, 2) ?? "?").toUpperCase();
  }
  const e = email?.trim();
  if (e) return e.slice(0, 2).toUpperCase();
  return "?";
}

export function HeaderSkeleton() {
  return (
    <header className="sticky top-0 z-40 h-14 border-b border-slate-200/80 bg-white/90 backdrop-blur-md sm:h-16">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16">
        <div className="h-6 w-36 rounded-md bg-slate-100 sm:w-44" aria-hidden />
        <div className="flex gap-2">
          <div className="h-9 w-16 rounded-xl bg-slate-100" aria-hidden />
          <div className="h-9 w-24 rounded-xl bg-slate-100" aria-hidden />
        </div>
      </div>
    </header>
  );
}

export function Header() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const immersive = isImmersiveRoute(pathname);

  const handleSignOut = () => {
    if (signingOut) return;
    setSigningOut(true);
    setMenuOpen(false);
    // Let Auth.js clear cookies and redirect — avoid redirect:false + location.replace,
    // which races session refetch and can immediately log the user back in.
    void signOut({ redirectTo: "/", redirect: true });
  };

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  const authReturnPath = useMemo(() => {
    if (
      pathname === "/login" ||
      pathname === "/signup" ||
      pathname === "/forgot-password" ||
      pathname === "/reset-password"
    ) {
      return null;
    }
    const q = searchParams.toString();
    return q ? `${pathname}?${q}` : pathname;
  }, [pathname, searchParams]);

  const loginHref = withAuthQuery("/login", authReturnPath);
  const signupHref = withAuthQuery("/signup", authReturnPath);

  const onAuthPage =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password";

  if (immersive) {
    return null;
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:gap-4">
          <Link
            href="/"
            className="min-w-0 truncate text-sm font-semibold tracking-tight text-slate-900 transition-colors duration-200 hover:text-primary sm:text-lg"
          >
            UPSC Practice Portal
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {status === "authenticated" && session?.user ? (
              <>
                {session.user.role === "admin" ? (
                  <Link
                    href="/admin"
                    className="hidden items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 md:inline-flex"
                  >
                    Admin
                  </Link>
                ) : null}
                <Link
                  href="/dashboard"
                  className="hidden items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 md:inline-flex"
                >
                  Dashboard
                </Link>
                <details className="group relative hidden md:block">
                  <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl p-1 pr-2 transition hover:bg-slate-100 [&::-webkit-details-marker]:hidden">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground shadow-sm ring-2 ring-white"
                      aria-hidden
                    >
                      {userInitials(session.user.name, session.user.email)}
                    </span>
                    <span className="hidden max-w-[120px] truncate text-sm font-medium text-slate-700 lg:inline xl:max-w-[160px]">
                      {session.user.name?.trim() || session.user.email}
                    </span>
                  </summary>
                  <div className="absolute right-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                    <button
                      type="button"
                      disabled={signingOut}
                      onClick={handleSignOut}
                      className="w-full px-4 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                      {signingOut ? "Signing out…" : "Sign out"}
                    </button>
                  </div>
                </details>
              </>
            ) : !onAuthPage ? (
              <>
                <Link
                  href={loginHref}
                  className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 sm:inline-flex"
                >
                  Sign in
                </Link>
                <Link
                  href={signupHref}
                  className="hidden h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary-hover sm:inline-flex"
                >
                  Get Started
                </Link>
              </>
            ) : null}

            <button
              type="button"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-50 md:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? (
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              ) : (
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 md:hidden" id="mobile-nav-drawer">
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
          <nav
            className="absolute right-0 top-0 flex h-full w-[min(100%,20rem)] flex-col border-l border-slate-200 bg-white shadow-xl animate-tab-content-in pt-[env(safe-area-inset-top,0px)]"
            aria-label="Mobile"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <span className="text-sm font-semibold text-slate-900">Menu</span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="min-h-10 min-w-10 rounded-full text-slate-500 hover:bg-slate-100"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
              {status === "authenticated" && session?.user ? (
                <>
                  {session.user.role === "admin" ? (
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="min-h-11 rounded-xl px-4 py-3 text-base font-medium text-slate-800 hover:bg-slate-50"
                    >
                      Admin panel
                    </Link>
                  ) : null}
                  <Link
                    href="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="min-h-11 rounded-xl px-4 py-3 text-base font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={handleSignOut}
                    className="mt-auto min-h-11 rounded-xl px-4 py-3 text-left text-base font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    {signingOut ? "Signing out…" : "Sign out"}
                  </button>
                </>
              ) : !onAuthPage ? (
                <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
                  <Link
                    href={loginHref}
                    onClick={() => setMenuOpen(false)}
                    className="min-h-11 rounded-xl border border-slate-200 px-4 py-3 text-center text-base font-semibold text-slate-800"
                  >
                    Sign in
                  </Link>
                  <Link
                    href={signupHref}
                    onClick={() => setMenuOpen(false)}
                    className="min-h-11 rounded-xl bg-primary px-4 py-3 text-center text-base font-semibold text-primary-foreground"
                  >
                    Get Started
                  </Link>
                </div>
              ) : null}
            </div>
          </nav>
        </div>
      ) : null}
    </>
  );
}
