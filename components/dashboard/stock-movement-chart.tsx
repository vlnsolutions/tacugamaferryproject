"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { fetchWeeklyMovements } from "@/lib/client/ticketing-api";
import type { WeeklyStockMovement } from "@/lib/types";

const movementSeries = {
  receipts: {
    label: "Receipts",
    color: "#4d79ff",
    dotClassName: "bg-[#4d79ff]",
  },
  sales: {
    label: "Sales",
    color: "#16a34a",
    dotClassName: "bg-[#16a34a]",
  },
  adjustments: {
    label: "Adjustments",
    color: "#f59e0b",
    dotClassName: "bg-[#f59e0b]",
  },
};

function ChartTooltipDot({ color }: { color: string }) {
  return (
    <span
      className={`h-2.5 w-2.5 rounded-full ${color}`}
    />
  );
}

function CustomLegend() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-4 text-[13px] text-muted-foreground">
      <div className="flex items-center gap-1.5">
        <ChartTooltipDot color={movementSeries.receipts.dotClassName} />
        <span>{movementSeries.receipts.label}</span>
      </div>
      <div className="flex items-center gap-1.5">
        <ChartTooltipDot color={movementSeries.sales.dotClassName} />
        <span>{movementSeries.sales.label}</span>
      </div>
      <div className="flex items-center gap-1.5">
        <ChartTooltipDot color={movementSeries.adjustments.dotClassName} />
        <span>{movementSeries.adjustments.label}</span>
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) => {
  if (!active || !payload) return null;
  return (
    <div className="rounded-lg border bg-card px-3 py-2.5 shadow-sm">
      <p className="text-[12px] font-medium text-foreground mb-1.5">{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2 text-[12px]">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-muted-foreground">{entry.name}</span>
          <span className="ml-auto font-medium tabular-nums text-foreground">{entry.value}</span>
        </div>
      ))}
    </div>
  );
};

export function StockMovementChart() {
  const [data, setData] = useState<WeeklyStockMovement[]>([]);

  useEffect(() => {
    async function load() {
      try {
        const result = await fetchWeeklyMovements();
        setData(result);
      } catch (e) {
        console.error("Failed to load weekly movements", e);
      }
    }
    load();
  }, []);

  if (data.length === 0) {
    return (
      <div className="flex h-[380px] w-full items-center justify-center rounded-xl bg-gray-50 text-sm text-gray-400">
        Gathering analytics data...
      </div>
    );
  }

  return (
    <div className="h-[380px] w-full sm:h-[420px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 18, right: 10, left: 4, bottom: 8 }}
          barGap={10}
          barCategoryGap="28%"
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#edf1f6"
            vertical={false}
          />
          <XAxis
            dataKey="day"
            tick={{ fontSize: 12, fill: "#111827" }}
            tickLine={false}
            axisLine={false}
            dy={6}
          />
          <YAxis
            tick={{ fontSize: 12, fill: "#111827" }}
            tickLine={false}
            axisLine={false}
            width={46}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: "#f6f8fc", radius: 10 }} />
          <Legend
            content={<CustomLegend />}
            iconType="circle"
            iconSize={7}
          />
          <Bar
            dataKey="receipts"
            name="Stock In"
            fill={movementSeries.receipts.color}
            radius={[6, 6, 0, 0]}
            maxBarSize={30}
          />
          <Bar
            dataKey="sales"
            name="Sales"
            fill={movementSeries.sales.color}
            radius={[6, 6, 0, 0]}
            maxBarSize={30}
          />
          <Bar
            dataKey="adjustments"
            name="Adjustments"
            fill={movementSeries.adjustments.color}
            radius={[6, 6, 0, 0]}
            maxBarSize={30}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

