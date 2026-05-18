export default function LearnSubjectLoading() {
  return (
    <div className="flex min-h-[50vh] flex-1 flex-col items-center justify-center gap-3 bg-slate-100 px-4">
      <div
        className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600"
        aria-hidden
      />
      <p className="text-sm text-slate-600">Loading course…</p>
    </div>
  );
}
