"use client";

import { useEffect, useMemo, useState } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { useSession } from "next-auth/react";
import type { SelectorSubject } from "@/models/selectorSubject";
import type { SubjectPerformance } from "@/app/data/performanceData";
import PerformanceChartBlock, {
  type PerformanceChartRow,
} from "./PerformanceChartBlock";
import {
  calendarDayKeyInTimeZone,
  parseDayKeyToLocalNoon,
} from "@/lib/calendarDayKey";
import { apiFetch } from "@/lib/apiClient";

type CalendarValue = Date | null | [Date | null, Date | null];

type Props = { selectedSubject: SelectorSubject };

function formatDayKeyLong(ymd: string) {
  const d = parseDayKeyToLocalNoon(ymd);
  if (Number.isNaN(d.getTime())) return ymd;
  return d.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatDayKeyShort(ymd: string) {
  const d = parseDayKeyToLocalNoon(ymd);
  if (Number.isNaN(d.getTime())) return ymd;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function pct(score: number, total: number) {
  if (!total) return 0;
  return Math.round((score / total) * 100);
}

function CalendarGlyph() {
  return (
    <svg
      className="h-5 w-5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export function PerformanceFooter({ selectedSubject }: Props) {
  const { status } = useSession();
  const [panelOpen, setPanelOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [subjectData, setSubjectData] = useState<SubjectPerformance>({});
  const [timeZone, setTimeZone] = useState("UTC");

  useEffect(() => {
    setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  }, []);

  useEffect(() => {
    if (status !== "authenticated") setPanelOpen(false);
  }, [status]);

  useEffect(() => {
    let cancelled = false;

    async function loadSubjectData() {
      if (status !== "authenticated") {
        if (!cancelled) setSubjectData({});
        return;
      }
      try {
        const payload = await apiFetch<{ byDate?: SubjectPerformance }>(
          `/api/performance?subject=${encodeURIComponent(selectedSubject)}&tz=${encodeURIComponent(timeZone)}&activity=Test`,
        );
        if (cancelled) return;
        setSubjectData(payload.byDate ?? {});
      } catch {
        if (cancelled) return;
        setSubjectData({});
      }
    }

    void loadSubjectData();

    const onRefresh = () => void loadSubjectData();
    window.addEventListener("local-performance-updated", onRefresh);
    return () => {
      cancelled = true;
      window.removeEventListener("local-performance-updated", onRefresh);
    };
  }, [selectedSubject, timeZone, status]);

  useEffect(() => {
    setSelectedDate(null);
  }, [selectedSubject]);

  /** Only lock scroll while the sheet is open; capture previous inline overflow when opening. */
  useEffect(() => {
    if (!panelOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [panelOpen]);

  /** Recharts measures the container; defer until mount so width/height are non-zero. */
  const [chartMounted, setChartMounted] = useState(false);
  useEffect(() => {
    setChartMounted(true);
  }, []);

  const datesWithData = new Set(Object.keys(subjectData));
  const selectedDayRecord = selectedDate ? subjectData[selectedDate] : null;

  const chartData: PerformanceChartRow[] = Object.entries(subjectData)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, record]) => ({
      date: formatDayKeyShort(dateKey),
      Practice: 0,
      Test: record.Test?.score ?? 0,
    }));

  const handleDateChange = (value: CalendarValue) => {
    const d = Array.isArray(value) ? value[0] : value;
    if (d instanceof Date && !Number.isNaN(d.getTime())) {
      setSelectedDate(calendarDayKeyInTimeZone(d, timeZone));
    } else {
      setSelectedDate(null);
    }
  };

  const calendarValue = useMemo(() => {
    if (!selectedDate) return undefined;
    const d = parseDayKeyToLocalNoon(selectedDate);
    return Number.isNaN(d.getTime()) ? undefined : d;
  }, [selectedDate]);

  return (
    <>
      {status === "authenticated" ? (
        <button
          type="button"
          aria-label="View your progress"
          title="View your progress"
          onClick={() => setPanelOpen(true)}
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-primary px-3 py-2.5 text-primary-foreground shadow-lg transition duration-200 ease-out hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:bottom-6 sm:right-6 sm:px-4 sm:py-3"
        >
          <CalendarGlyph />
          <span className="text-sm font-semibold tracking-tight">Progress</span>
        </button>
      ) : null}

      {panelOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30"
          onClick={() => setPanelOpen(false)}
          aria-hidden="true"
        />
      )}

      <div
        className={`fixed bottom-0 left-0 right-0 z-50 overflow-y-auto rounded-t-2xl bg-white shadow-xl transition-transform duration-300 ease-in-out ${
          panelOpen ? "translate-y-0" : "translate-y-full"
        } ${panelOpen ? "pointer-events-auto" : "pointer-events-none"}`}
        style={{ height: "min(85vh, 640px)" }}
        aria-hidden={!panelOpen}
      >
        <div className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex gap-3">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <CalendarGlyph />
              </span>
              <div>
                <h2 className="text-xl font-semibold text-slate-800">
                  Your performance
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Calendar and chart use your device time zone ({timeZone}).
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close panel"
              onClick={() => setPanelOpen(false)}
              className="cursor-pointer rounded-full p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-slate-800"
            >
              <CloseIcon />
            </button>
          </div>

          <div className="mt-4">
            <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
              Viewing: {selectedSubject} performance
            </span>
          </div>

          <div className="mt-6 overflow-x-auto [&_.react-calendar]:w-full">
            <Calendar
              value={calendarValue}
              onChange={handleDateChange}
              tileClassName={({ date, view }) => {
                if (view !== "month") return null;
                return datesWithData.has(calendarDayKeyInTimeZone(date, timeZone))
                  ? "has-test"
                  : null;
              }}
            />
            <p className="mt-2 text-xs text-slate-500">
              Days with a dot are dates you completed a full mock test. Tap a day to
              see your score below the chart.
            </p>
          </div>

          {panelOpen && chartMounted && chartData.length > 0 && (
            <PerformanceChartBlock
              data={chartData}
              subjectLabel={selectedSubject}
            />
          )}

          <div className="mt-8 border-t border-slate-100 pt-6">
            {!selectedDate && (
              <p className="text-sm text-slate-500">
                Select a date on the calendar to see your mock test score for that day.
              </p>
            )}

            {selectedDate && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-800">
                  {formatDayKeyLong(selectedDate)}
                </h3>

                {!selectedDayRecord && (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                    No mock test was recorded for{" "}
                    <span className="font-medium text-slate-800">
                      {selectedSubject}
                    </span>{" "}
                    on this calendar day in your time zone. Try another date
                    with a dot, or complete a session and open this panel again.
                  </p>
                )}

                {selectedDayRecord && (
                  <div className="space-y-4">
                    {selectedDayRecord.Test && (
                      <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                          Full mock test
                        </p>
                        <p className="mt-2 text-3xl font-bold text-emerald-700">
                          {selectedDayRecord.Test.score}
                          <span className="text-lg font-semibold text-emerald-600/80">
                            /{selectedDayRecord.Test.total}
                          </span>
                        </p>
                        <p className="mt-2 text-sm leading-relaxed text-slate-700">
                          You answered{" "}
                          <span className="font-semibold text-slate-900">
                            {selectedDayRecord.Test.score}
                          </span>{" "}
                          out of{" "}
                          <span className="font-semibold text-slate-900">
                            {selectedDayRecord.Test.total}
                          </span>{" "}
                          questions correctly — about{" "}
                          <span className="font-semibold text-slate-900">
                            {pct(
                              selectedDayRecord.Test.score,
                              selectedDayRecord.Test.total,
                            )}
                            %
                          </span>{" "}
                          accuracy for this timed sitting. Use the chart above to
                          compare this day with your other mock attempts.
                        </p>
                      </div>
                    )}

                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
