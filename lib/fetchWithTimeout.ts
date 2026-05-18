import { combineAbortSignals } from "@/lib/abortSignals";

/** Abort `fetch` after `timeoutMs` so the UI does not hang forever. Honors caller `signal`. */
export function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs = 25000,
): Promise<Response> {
  const timeoutCtrl = new AbortController();
  const id = setTimeout(() => timeoutCtrl.abort(), timeoutMs);
  const signal = combineAbortSignals(init.signal, timeoutCtrl.signal);
  return fetch(input, { ...init, signal }).finally(() => {
    clearTimeout(id);
  });
}
