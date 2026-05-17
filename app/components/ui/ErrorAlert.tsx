type Props = {
  message: string;
  hint?: string | null;
  onDismiss?: () => void;
  className?: string;
};

export function ErrorAlert({ message, hint, onDismiss, className = "" }: Props) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className={`rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p>{message}</p>
          {hint ? <p className="mt-1 text-xs leading-relaxed text-red-900/90">{hint}</p> : null}
        </div>
        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            className="shrink-0 text-xs font-medium text-red-700 hover:underline"
            aria-label="Dismiss error"
          >
            Dismiss
          </button>
        ) : null}
      </div>
    </div>
  );
}
