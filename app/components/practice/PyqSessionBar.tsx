"use client";

type Props = {
  showTimer: boolean;
  elapsedSeconds: number;
  currentIndex: number;
  total: number;
  onExit: () => void;
};

function fmtElapsed(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function PyqSessionBar({ showTimer, elapsedSeconds, currentIndex, total, onExit }: Props) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur-md pt-[env(safe-area-inset-top,0px)]">
      <div className="mx-auto flex h-[var(--exam-bar-height)] max-w-6xl items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-6">
          {showTimer ? (
            <div className="shrink-0">
              <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500 sm:text-xs">
                Elapsed
              </p>
              <p className="font-mono text-xl font-semibold tabular-nums text-slate-800 sm:text-2xl">
                {fmtElapsed(elapsedSeconds)}
              </p>
            </div>
          ) : null}
          <div className="min-w-0">
            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500 sm:text-xs">
              Question
            </p>
            <p className="truncate text-base font-semibold text-slate-900 sm:text-lg">
              {currentIndex + 1}
              <span className="text-slate-400">/{total}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="min-h-10 shrink-0 rounded-full border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 active:bg-slate-100 sm:px-4"
        >
          Exit
        </button>
      </div>
    </header>
  );
}
