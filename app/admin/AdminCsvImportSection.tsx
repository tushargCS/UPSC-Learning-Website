"use client";

import { useRef, useState } from "react";
import type { CsvImportResult } from "@/lib/adminCsvImportTypes";
import { downloadCsvFile } from "@/lib/adminCsvTemplates";
import { apiFetch, getClientErrorMessage } from "@/lib/apiClient";
import { ErrorAlert } from "@/app/components/ui/ErrorAlert";

type Props = {
  title?: string;
  description: string;
  templateCsv: string;
  templateFilename: string;
  importUrl: string;
  importBody: Record<string, string>;
  onImported: () => void;
};

export function AdminCsvImportSection({
  title = "Import from CSV",
  description,
  templateCsv,
  templateFilename,
  importUrl,
  importBody,
  onImported,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [csvText, setCsvText] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CsvImportResult | null>(null);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setResult(null);
    setError(null);
    if (!file) {
      setFileName(null);
      setCsvText(null);
      return;
    }
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Please choose a .csv file.");
      setFileName(null);
      setCsvText(null);
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      if (!text.trim()) {
        setError("CSV file is empty.");
        setCsvText(null);
        return;
      }
      setCsvText(text);
    };
    reader.onerror = () => {
      setError("Could not read the file.");
      setCsvText(null);
    };
    reader.readAsText(file);
  };

  const upload = async () => {
    if (!csvText) {
      setError("Select a CSV file first.");
      return;
    }
    setUploading(true);
    setError(null);
    setResult(null);
    try {
      const data = await apiFetch<CsvImportResult>(importUrl, {
        method: "POST",
        body: JSON.stringify({ csv: csvText, ...importBody }),
      });
      setResult(data);
      if (data.created > 0) {
        onImported();
      }
    } catch (e) {
      setError(getClientErrorMessage(e, "Import failed. Please try again."));
    } finally {
      setUploading(false);
    }
  };

  const clearFile = () => {
    setFileName(null);
    setCsvText(null);
    setResult(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <section className="mb-10 rounded-lg border border-dashed border-zinc-300 bg-white p-5">
      <h2 className="text-lg font-medium text-zinc-900">{title}</h2>
      <p className="mt-1 text-sm text-zinc-500">{description}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50"
          onClick={() => downloadCsvFile(templateFilename, templateCsv)}
        >
          Download template
        </button>
        <label className="cursor-pointer rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50">
          Choose CSV
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={onFileChange}
          />
        </label>
        {fileName ? (
          <button
            type="button"
            className="rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-50"
            onClick={clearFile}
          >
            Clear
          </button>
        ) : null}
      </div>

      {fileName ? (
        <p className="mt-2 text-xs text-zinc-500">
          Selected: <span className="font-medium text-zinc-700">{fileName}</span>
        </p>
      ) : null}

      {error ? <ErrorAlert className="mt-3" message={error} /> : null}

      {result ? (
        <div className="mt-3 space-y-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-800">
          <p>
            Imported <strong>{result.created}</strong> question{result.created === 1 ? "" : "s"}
            {result.failed > 0 ? (
              <>
                {" "}
                · <span className="text-red-700">{result.failed} failed</span>
              </>
            ) : null}
          </p>
          {result.errors.length > 0 ? (
            <ul className="max-h-40 overflow-y-auto text-xs text-red-800">
              {result.errors.slice(0, 20).map((err) => (
                <li key={`${err.line}-${err.message}`}>
                  Line {err.line}: {err.message}
                </li>
              ))}
              {result.errors.length > 20 ? (
                <li className="text-zinc-500">…and {result.errors.length - 20} more</li>
              ) : null}
            </ul>
          ) : null}
        </div>
      ) : null}

      <button
        type="button"
        disabled={!csvText || uploading}
        className="mt-4 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
        onClick={() => void upload()}
      >
        {uploading ? "Importing…" : "Upload & import"}
      </button>
    </section>
  );
}
