type Props = {
  value: number;
  className?: string;
  "aria-label"?: string;
};

export function ProgressBar({ value, className = "", "aria-label": ariaLabel }: Props) {
  const pct = Math.min(100, Math.max(0, Math.round(value)));
  return (
    <div
      className={`h-2 w-full overflow-hidden rounded-full bg-slate-200/90 ${className}`}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={ariaLabel ?? "Progress"}
    >
      <div
        className="h-full rounded-full bg-emerald-500 transition-[width] duration-300 ease-out"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
