"use client";

import { useCallback, useMemo, useState } from "react";
import { formatVideoTimestamp } from "@/lib/formatTimestamp";

export type TimelineNoteMarker = {
  id: string;
  timestamp: number;
  content: string;
};

type Props = {
  duration: number;
  currentTime: number;
  markers: TimelineNoteMarker[];
  onSeek: (seconds: number) => void;
};

export function VideoTimeline({ duration, currentTime, markers, onSeek }: Props) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const hovered = useMemo(
    () => markers.find((m) => m.id === hoveredId) ?? null,
    [markers, hoveredId],
  );

  const onBarClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (duration <= 0) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      onSeek(ratio * duration);
    },
    [duration, onSeek],
  );

  if (duration <= 0) return null;

  return (
    <div className="border-t border-slate-800/80 bg-slate-950 px-3 py-3">
      <div
        role="slider"
        aria-label="Video progress"
        aria-valuemin={0}
        aria-valuemax={Math.floor(duration)}
        aria-valuenow={Math.floor(currentTime)}
        tabIndex={0}
        className="group relative h-2 cursor-pointer rounded-full bg-slate-700/80"
        onClick={onBarClick}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") onSeek(Math.min(duration, currentTime + 5));
          if (e.key === "ArrowLeft") onSeek(Math.max(0, currentTime - 5));
        }}
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-indigo-500 transition-[width] duration-150"
          style={{ width: `${pct}%` }}
        />
        {markers.map((m) => {
          const left = Math.min(100, Math.max(0, (m.timestamp / duration) * 100));
          return (
            <button
              key={m.id}
              type="button"
              className="absolute top-1/2 z-10 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-amber-400 shadow-sm transition-transform duration-150 hover:scale-125 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              style={{ left: `${left}%` }}
              aria-label={`Note at ${formatVideoTimestamp(m.timestamp)}`}
              onMouseEnter={() => setHoveredId(m.id)}
              onMouseLeave={() => setHoveredId((id) => (id === m.id ? null : id))}
              onClick={(e) => {
                e.stopPropagation();
                onSeek(m.timestamp);
              }}
            />
          );
        })}
        {hovered ? (
          <div
            className="pointer-events-none absolute bottom-full z-20 mb-2 max-w-[14rem] -translate-x-1/2 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-left shadow-xl"
            style={{
              left: `${Math.min(92, Math.max(8, (hovered.timestamp / duration) * 100))}%`,
            }}
          >
            <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-300">
              {formatVideoTimestamp(hovered.timestamp)}
            </p>
            <p className="mt-0.5 line-clamp-2 text-xs text-slate-200">{hovered.content}</p>
          </div>
        ) : null}
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] font-medium tabular-nums text-slate-500">
        <span>{formatVideoTimestamp(currentTime)}</span>
        <span>{formatVideoTimestamp(duration)}</span>
      </div>
    </div>
  );
}
