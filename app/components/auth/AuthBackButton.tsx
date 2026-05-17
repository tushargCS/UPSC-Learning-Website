"use client";

import { useRouter } from "next/navigation";

/** Shared highlighted back control — use site-wide for consistency. */
export const BACK_BUTTON_CLASS =
  "inline-flex min-h-9 w-fit items-center rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-900 shadow-sm transition-colors duration-200 hover:border-indigo-300 hover:bg-indigo-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";

/** Same as `BACK_BUTTON_CLASS` with bottom spacing for page content layouts. */
export const BACK_BUTTON_BLOCK_CLASS = `${BACK_BUTTON_CLASS} mb-6`;

type Props = {
  /** Extra classes merged after the base style (e.g. `mb-6`). Prefer `block` prop for standard page margin. */
  className?: string;
  /** Adds `mb-6` below the button (common on setup / hub pages). */
  block?: boolean;
  label?: string;
  /**
   * Explicit destination (recommended for practice / nested flows).
   * When set, never uses `router.back()` — avoids history loops.
   */
  href?: string;
  /** Use with `href` to avoid stacking duplicate history entries. */
  replace?: boolean;
  /** When there is no history stack (e.g. direct open), navigate here instead of "/" */
  fallbackHref?: string;
};

function resolveClassName(className: string | undefined, block: boolean): string {
  const base = block ? BACK_BUTTON_BLOCK_CLASS : BACK_BUTTON_CLASS;
  if (!className?.trim()) return base;
  return `${base} ${className.trim()}`;
}

/**
 * Back navigation: prefer explicit `href` (predictable). Otherwise browser back when possible,
 * else `fallbackHref` (auth pages).
 */
export function AuthBackButton({
  className,
  block = false,
  label = "Back",
  href,
  replace = false,
  fallbackHref = "/",
}: Props) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => {
        if (href) {
          if (replace) router.replace(href);
          else router.push(href);
          return;
        }
        if (typeof window !== "undefined" && window.history.length > 1) {
          router.back();
        } else {
          router.push(fallbackHref);
        }
      }}
      className={resolveClassName(className, block)}
    >
      {label}
    </button>
  );
}
