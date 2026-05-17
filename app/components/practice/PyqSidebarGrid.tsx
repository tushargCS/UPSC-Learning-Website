"use client";

type Props = {
  total: number;
  currentIndex: number;
  answers: (number | null)[];
  marked: boolean[];
  onSelect: (index: number) => void;
};

export function PyqSidebarGrid({ total, currentIndex, answers, marked, onSelect }: Props) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
        Navigator
      </p>
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-5">
        {Array.from({ length: total }, (_, i) => {
          const answered = answers[i] !== null;
          const mark = marked[i];
          const current = i === currentIndex;
          let cls =
            "flex h-10 w-full cursor-pointer items-center justify-center rounded-lg text-sm font-medium transition-all duration-200 ";
          if (current) {
            cls += answered
              ? "bg-primary text-primary-foreground ring-2 ring-primary/40"
              : "border-2 border-primary bg-white text-slate-900 ring-2 ring-primary/15";
          } else if (mark) {
            cls += "border border-amber-400 bg-amber-50 text-amber-950 hover:bg-amber-100";
          } else if (answered) {
            cls += "bg-emerald-100 text-emerald-900 hover:bg-emerald-200";
          } else {
            cls += "bg-slate-100 text-slate-600 hover:bg-slate-200";
          }
          return (
            <button key={i} type="button" onClick={() => onSelect(i)} className={cls}>
              {i + 1}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        <span className="inline-block h-2 w-2 rounded-full bg-primary align-middle" /> Current ·{" "}
        <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 align-middle" /> Answered ·{" "}
        <span className="inline-block h-2 w-2 rounded-full bg-amber-400 align-middle" /> Review ·{" "}
        <span className="inline-block h-2 w-2 rounded-full bg-slate-200 align-middle" /> Unseen
      </p>
    </div>
  );
}
