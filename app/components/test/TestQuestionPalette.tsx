"use client";

type Props = {
  total: number;
  loadedCount: number;
  currentIndex: number;
  answers: (number | null)[];
  marked: boolean[];
  onSelect: (index: number) => void;
};

export function TestQuestionPalette({
  total,
  loadedCount,
  currentIndex,
  answers,
  marked,
  onSelect,
}: Props) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
        Question palette
      </p>
      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10 sm:gap-2">
        {Array.from({ length: total }, (_, i) => {
          const isLoaded = i < loadedCount;
          const answered = answers[i] !== null;
          const isMarked = marked[i];
          const isCurrent = i === currentIndex;

          let cell =
            "flex h-8 w-full items-center justify-center rounded-md text-xs font-medium transition-all duration-150 sm:h-9 sm:text-sm ";
          if (!isLoaded) {
            cell += "cursor-not-allowed bg-slate-50 text-slate-300";
          } else if (isCurrent) {
            cell += isMarked
              ? "cursor-pointer bg-amber-500 text-white ring-2 ring-amber-300"
              : answered
                ? "cursor-pointer bg-emerald-600 text-white ring-2 ring-emerald-400"
                : "cursor-pointer border-2 border-slate-800 bg-white text-slate-900 ring-2 ring-slate-200";
          } else if (isMarked) {
            cell += "cursor-pointer bg-amber-100 text-amber-900 hover:bg-amber-200";
          } else if (answered) {
            cell += "cursor-pointer bg-emerald-500 text-white hover:bg-emerald-600";
          } else {
            cell += "cursor-pointer bg-rose-100 text-rose-800 hover:bg-rose-200";
          }

          return (
            <button
              key={i}
              type="button"
              disabled={!isLoaded}
              onClick={() => onSelect(i)}
              className={cell}
              title={!isLoaded ? "Loading…" : undefined}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
        <p>
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 align-middle" /> Answered
        </p>
        <p>
          <span className="inline-block h-2 w-2 rounded-full bg-rose-300 align-middle" /> Not answered
        </p>
        <p>
          <span className="inline-block h-2 w-2 rounded-full bg-amber-400 align-middle" /> Marked
        </p>
      </div>
    </div>
  );
}