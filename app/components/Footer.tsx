"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isImmersiveRoute } from "@/lib/routeLayout";

export function Footer() {
  const pathname = usePathname();

  if (isImmersiveRoute(pathname)) {
    return null;
  }

  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-slate-200/80 bg-white pb-[env(safe-area-inset-bottom,0px)]">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-6 text-sm text-slate-600 sm:flex-row sm:justify-between sm:py-8">
        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          <Link href="/about" className="font-medium text-slate-700 transition hover:text-primary">
            About
          </Link>
          <Link href="/contact" className="font-medium text-slate-700 transition hover:text-primary">
            Contact
          </Link>
          <Link href="/privacy" className="font-medium text-slate-700 transition hover:text-primary">
            Privacy
          </Link>
        </nav>
        <p className="text-center text-xs text-slate-500 sm:text-right">
          © {year} UPSC Practice Portal
        </p>
      </div>
    </footer>
  );
}
