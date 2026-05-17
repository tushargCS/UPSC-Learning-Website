"use client";

type Props = {
  currentIndex: number;
  total: number;
  canPrev: boolean;
  canNext: boolean;
  marked: boolean;
  onPrev: () => void;
  onNext: () => void;
  onMark: () => void;
  onSubmit: () => void;
  onOpenPalette: () => void;
};

export function ExamMobileBottomBar({
  currentIndex,
  total,
  canPrev,
  canNext,
  marked,
  onPrev,
  onNext,
  onMark,
  onSubmit,
  onOpenPalette,
}: Props) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom,0px)] lg:hidden">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2.5">
        <button
          type="button"
          disabled={!canPrev}
          onClick={onPrev}
          className="min-h-11 min-w-[4.5rem] flex-1 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-800 transition active:bg-slate-50 disabled:opacity-40"
        >
          Prev
        </button>
        <button
          type="button"
          onClick={onOpenPalette}
          className="min-h-11 min-w-[4.5rem] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-800 transition active:bg-slate-100"
          aria-label="Open question palette"
        >
          Q{currentIndex + 1}/{total}
        </button>
        <button
          type="button"
          onClick={onMark}
          className={`min-h-11 rounded-xl border px-3 text-sm font-semibold transition active:opacity-90 ${
            marked
              ? "border-amber-400 bg-amber-50 text-amber-900"
              : "border-slate-200 text-slate-700"
          }`}
          aria-label={marked ? "Unmark for review" : "Mark for review"}
        >
          ★
        </button>
        <button
          type="button"
          disabled={!canNext}
          onClick={onNext}
          className="min-h-11 min-w-[4.5rem] flex-1 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-800 transition active:bg-slate-50 disabled:opacity-40"
        >
          Next
        </button>
        <button
          type="button"
          onClick={onSubmit}
          className="min-h-11 shrink-0 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition active:bg-emerald-700"
        >
          Submit
        </button>
      </div>
    </div>
  );
}
