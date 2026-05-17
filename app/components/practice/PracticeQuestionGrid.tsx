"use client";

type Props = {
  total: number;
  currentIndex: number;
  answers: (number | null)[];
  onSelect: (index: number) => void;
  /** Wider grid for long tests (e.g. 50 questions) */
  dense?: boolean;
};

export function PracticeQuestionGrid({
  total,
  currentIndex,
  answers,
  onSelect,
  dense = false,
}: Props) {
  const gridClass = dense
    ? "grid grid-cols-5 gap-1.5 sm:grid-cols-10 sm:gap-2"
    : "grid grid-cols-5 gap-2 sm:grid-cols-5";

  const cellSize = dense
    ? "flex h-8 w-full cursor-pointer items-center justify-center rounded-md text-xs font-medium transition-all duration-200 sm:h-9 sm:text-sm "
    : "flex h-10 w-full cursor-pointer items-center justify-center rounded-lg text-sm font-medium transition-all duration-200 ";

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
        Questions
      </p>
      <div className={gridClass}>
        {Array.from({ length: total }, (_, i) => {
          const attempted = answers[i] !== null;
          const current = i === currentIndex;
          let cell = cellSize;
          if (current && attempted) {
            cell += "bg-emerald-600 text-white shadow-md ring-2 ring-emerald-500/40";
          } else if (current && !attempted) {
            cell +=
              "border-2 border-emerald-600 bg-white text-emerald-800 ring-2 ring-emerald-100";
          } else if (attempted) {
            cell += "bg-emerald-100 text-emerald-900 hover:bg-emerald-200";
          } else {
            cell += "bg-slate-100 text-slate-600 hover:bg-slate-200";
          }
          return (
            <button key={i} type="button" onClick={() => onSelect(i)} className={cell}>
              {i + 1}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-gray-500">
        <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 align-middle" />{" "}
        Attempted ·{" "}
        <span className="inline-block h-2 w-2 rounded-full bg-slate-200 align-middle" />{" "}
        Not visited
      </p>
    </div>
  );
}
