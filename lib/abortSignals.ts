/** Combine multiple abort signals (timeout + caller cancellation). */
export function combineAbortSignals(
  ...signals: (AbortSignal | null | undefined)[]
): AbortSignal {
  const active = signals.filter((s): s is AbortSignal => s != null);
  if (active.length === 0) {
    return new AbortController().signal;
  }
  if (active.length === 1) {
    return active[0]!;
  }
  if (typeof AbortSignal.any === "function") {
    return AbortSignal.any(active);
  }
  const ctrl = new AbortController();
  const onAbort = () => {
    if (!ctrl.signal.aborted) {
      ctrl.abort(active.find((s) => s.aborted)?.reason);
    }
  };
  for (const s of active) {
    if (s.aborted) {
      onAbort();
      break;
    }
    s.addEventListener("abort", onAbort, { once: true });
  }
  return ctrl.signal;
}
