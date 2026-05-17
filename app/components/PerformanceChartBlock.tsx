"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type PerformanceChartRow = {
  date: string;
  Practice: number;
  Test: number;
};

type Props = {
  data: PerformanceChartRow[];
  subjectLabel: string;
};

export default function PerformanceChartBlock({ data, subjectLabel }: Props) {
  if (!data?.length) {
    return null;
  }

  const yMax = Math.max(
    10,
    ...data.flatMap((d) => [d.Practice ?? 0, d.Test ?? 0]),
  );
  const yTop = Number.isFinite(yMax) ? yMax : 10;

  return (
    <div className="mt-8">
      <p className="mb-3 text-sm font-medium text-slate-700">
        Overall activity — {subjectLabel}
      </p>
      <div className="h-[180px] w-full min-h-[180px] min-w-0 sm:h-[200px] sm:min-h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
            barCategoryGap="30%"
            barGap={4}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#f0f0f0"
              vertical={false}
            />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: "#6b7280" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={[0, yTop]}
              tick={{ fontSize: 11, fill: "#6b7280" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "0.75rem",
                border: "1px solid #e5e7eb",
                fontSize: "12px",
              }}
            />
            <Bar dataKey="Practice" fill="#059669" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Test" fill="#34d399" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
