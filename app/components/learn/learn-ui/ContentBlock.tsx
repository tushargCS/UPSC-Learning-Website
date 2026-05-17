"use client";

import type { LessonCallout } from "@/lib/learnCurriculum";

function ParagraphLine({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <p className="mb-4 text-[17px] leading-[1.7] text-slate-700 last:mb-0">
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
          const inner = part.slice(2, -2);
          return (
            <mark
              key={i}
              className="rounded bg-indigo-100/90 px-1 py-0.5 font-medium text-indigo-950"
            >
              {inner}
            </mark>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </p>
  );
}

function CalloutCard({ c }: { c: LessonCallout }) {
  const styles =
    c.variant === "exam_tip"
      ? "border-amber-200 bg-amber-50/90 text-amber-950"
      : c.variant === "important"
        ? "border-indigo-200 bg-indigo-50/90 text-indigo-950"
        : "border-emerald-200 bg-emerald-50/90 text-emerald-950";

  const label =
    c.variant === "exam_tip"
      ? "Exam tip"
      : c.variant === "important"
        ? "Important"
        : "Example";

  return (
    <aside
      className={`my-4 rounded-xl border px-4 py-3 text-sm shadow-sm transition-colors duration-200 ${styles}`}
    >
      <p className="text-[11px] font-semibold uppercase tracking-wide opacity-80">{label}</p>
      <p className="mt-1 font-semibold leading-snug">{c.title}</p>
      <p className="mt-1.5 leading-relaxed opacity-95">{c.body}</p>
    </aside>
  );
}

type Props = {
  paragraphs: string[];
  callouts?: LessonCallout[];
};

export function ContentBlock({ paragraphs, callouts }: Props) {
  return (
    <div className="max-w-none">
      {paragraphs.map((p, i) => (
        <ParagraphLine key={i} text={p} />
      ))}
      {callouts?.map((c, i) => (
        <CalloutCard key={`callout-${i}`} c={c} />
      ))}
    </div>
  );
}
