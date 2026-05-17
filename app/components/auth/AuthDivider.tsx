export function AuthDivider() {
  return (
    <div className="relative my-6 flex items-center">
      <div className="grow border-t border-slate-200" aria-hidden />
      <span className="mx-4 shrink-0 text-xs font-medium uppercase tracking-wide text-slate-400">
        or
      </span>
      <div className="grow border-t border-slate-200" aria-hidden />
    </div>
  );
}
