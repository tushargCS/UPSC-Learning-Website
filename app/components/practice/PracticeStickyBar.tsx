"use client";

type Props = {
  mm: string;
  ss: string;
  currentIndex: number;
  total: number;
  onExit: () => void;
};

export function PracticeStickyBar({ mm, ss, currentIndex, total, onExit }: Props) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-gray-200 bg-white/95 shadow-sm backdrop-blur-md pt-[env(safe-area-inset-top,0px)]">
      <div className="mx-auto flex h-[var(--exam-bar-height)] max-w-6xl items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-6">
          <div className="shrink-0">
            <p className="text-[10px] font-medium uppercase tracking-wide text-gray-500 sm:text-xs">
              Time left
            </p>
            <p className="font-mono text-xl font-semibold tabular-nums text-emerald-700 sm:text-2xl">
              {mm}:{ss}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-medium uppercase tracking-wide text-gray-500 sm:text-xs">
              Question
            </p>
            <p className="truncate text-base font-semibold text-slate-800 sm:text-lg">
              {currentIndex + 1}
              <span className="text-gray-400">/{total}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="min-h-10 shrink-0 rounded-full border border-gray-200 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-gray-50 active:bg-gray-100 sm:px-4"
        >
          Exit
        </button>
      </div>
    </header>
  );
}
