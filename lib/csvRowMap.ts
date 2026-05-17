import { normalizeCsvHeader } from "@/lib/parseCsv";

export function headerIndexMap(headerRow: string[]): Map<string, number> {
  const map = new Map<string, number>();
  headerRow.forEach((h, i) => {
    const key = normalizeCsvHeader(h);
    if (key && !map.has(key)) map.set(key, i);
  });
  return map;
}

export function cell(row: string[], map: Map<string, number>, ...keys: string[]): string {
  for (const key of keys) {
    const i = map.get(key);
    if (i !== undefined) return (row[i] ?? "").trim();
  }
  return "";
}

export function parseBoolish(raw: string, defaultValue: boolean): boolean {
  const s = raw.trim().toLowerCase();
  if (!s) return defaultValue;
  if (["1", "true", "yes", "y", "active"].includes(s)) return true;
  if (["0", "false", "no", "n", "inactive"].includes(s)) return false;
  return defaultValue;
}

export function parseOptionsFromRow(
  row: string[],
  map: Map<string, number>,
): [string, string, string, string] | { error: string } {
  const jsonRaw = cell(row, map, "options");
  if (jsonRaw.startsWith("[")) {
    try {
      const v = JSON.parse(jsonRaw) as unknown;
      if (!Array.isArray(v) || v.length !== 4) {
        return { error: "options JSON must be an array of four strings." };
      }
      const opts = v.map((x) => String(x).trim()) as [string, string, string, string];
      if (opts.some((o) => !o)) return { error: "Each option must be non-empty." };
      return opts;
    } catch {
      return { error: "Invalid options JSON." };
    }
  }

  const a = cell(row, map, "option_a", "optiona");
  const b = cell(row, map, "option_b", "optionb");
  const c = cell(row, map, "option_c", "optionc");
  const d = cell(row, map, "option_d", "optiond");
  if (!a || !b || !c || !d) {
    return { error: "Provide option_a–option_d columns or a JSON options array." };
  }
  return [a, b, c, d];
}

export function parseCorrectIndex(
  row: string[],
  map: Map<string, number>,
): { index: number } | { error: string } {
  const letterRaw = cell(row, map, "correct_answer", "correctanswer", "correct");
  if (letterRaw) {
    const u = letterRaw.toUpperCase();
    const letterMap: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };
    if (u in letterMap) return { index: letterMap[u] };
    return { error: "correct_answer must be A, B, C, or D." };
  }

  const idxRaw = cell(row, map, "correct_index", "correctindex", "correct_option");
  if (!idxRaw) return { error: "correct_index (0–3) or correct_answer (A–D) is required." };

  const n = Number(idxRaw);
  if (!Number.isInteger(n) || n < 0 || n > 3) {
    return { error: "correct_index must be 0, 1, 2, or 3." };
  }
  return { index: n };
}
