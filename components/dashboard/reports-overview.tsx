"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BarChart3,
  PieChart as PieChartIcon,
  TrendingUp,
} from "lucide-react";
import { InfoChip, SurfaceHeader } from "@/components/page-system";
import { type ReportsPayload } from "@/lib/client/ticketing-api";
import { cn } from "@/lib/utils";
import { useTenant } from "@/hooks/use-tenant";

type SalesByOutletRow = ReportsPayload["salesByOutlet"][number];
type SalesByStaffRow = ReportsPayload["salesByStaff"][number];
type ProductPerformanceRow = ReportsPayload["productPerformance"][number];

const chartColors = [
  { fill: "#3f7ae8", dotClassName: "bg-[#3f7ae8]" },
  { fill: "#18b57a", dotClassName: "bg-[#18b57a]" },
  { fill: "#f3a10a", dotClassName: "bg-[#f3a10a]" },
  { fill: "#ef4444", dotClassName: "bg-[#ef4444]" },
  { fill: "#06b6d4", dotClassName: "bg-[#06b6d4]" },
  { fill: "#8b5cf6", dotClassName: "bg-[#8b5cf6]" },
];

function formatCompactCurrency(value: number) {
  return `SLE ${Math.round(value).toLocaleString("en-US")}`;
}

function formatMoney(value: number) {
  return `SLE ${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

interface ReportsOverviewProps {
  reports: ReportsPayload | null;
  canViewProfit: boolean;
}

export function ReportsOverview({ reports, canViewProfit }: ReportsOverviewProps) {
  const { activeTenant } = useTenant();
  const topProduct = reports?.productPerformance[0];
  const stationLabel = activeTenant?.slug === 'ferry' ? 'Station' : 'Center';

  return (
    <div className="space-y-12">
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <article className="rounded-[32px] border border-slate-100 bg-white p-8 shadow-sm">
          <div className="flex items-start gap-4 mb-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <BarChart3 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-[1.25rem] font-bold tracking-tight text-[#0f172a]">Revenue by {stationLabel}</h2>
              <p className="mt-1 text-[0.95rem] font-medium text-slate-500">Distribution across operational nodes</p>
            </div>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={reports?.salesByOutlet ?? []} margin={{ top: 4, right: 6, left: -12, bottom: 0 }} barCategoryGap="18%">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#94a3b8", fontWeight: 600 }} />
                <YAxis tickFormatter={formatCompactCurrency} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#94a3b8", fontWeight: 600 }} width={60} />
                <Tooltip
                  formatter={(value: number) => [formatMoney(value), "Sales amount"]}
                  contentStyle={{ borderRadius: 20, border: "none", boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1)" }}
                  cursor={{ fill: "#f8fafc" }}
                />
                <Bar dataKey="amount" radius={[10, 10, 0, 0]} maxBarSize={60}>
                  {(reports?.salesByOutlet ?? []).map((entry: SalesByOutletRow, index: number) => (
                    <Cell key={entry.name} fill={chartColors[index % chartColors.length].fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="rounded-[32px] border border-slate-100 bg-white p-8 shadow-sm">
          <div className="flex items-start gap-4 mb-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-50 text-green-600">
              <PieChartIcon className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-[1.25rem] font-bold tracking-tight text-[#0f172a]">Issuance by Staff</h2>
              <p className="mt-1 text-[0.95rem] font-medium text-slate-500">Individual performance contribution</p>
            </div>
          </div>

          <div className="h-[300px] w-full flex flex-col items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={reports?.salesByStaff ?? []}
                  dataKey="amount"
                  nameKey="name"
                  innerRadius={70}
                  outerRadius={110}
                  paddingAngle={6}
                  cornerRadius={8}
                  stroke="none"
                >
                  {(reports?.salesByStaff ?? []).map((entry: SalesByStaffRow, index: number) => (
                    <Cell key={entry.name} fill={chartColors[index % chartColors.length].fill} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [formatMoney(value), "Sales amount"]}
                  contentStyle={{ borderRadius: 20, border: "none", boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1)" }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-6 text-[0.85rem] font-bold text-slate-500">
              {(reports?.salesByStaff ?? []).map((entry: SalesByStaffRow, index: number) => (
                <div key={entry.name} className="flex items-center gap-2">
                  <span className={chartColors[index % chartColors.length].dotClassName + " h-3 w-3 rounded-full"} />
                  <span>{entry.name}</span>
                </div>
              ))}
            </div>
          </div>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-8 xl:grid-cols-2">
        <article className="overflow-hidden rounded-[32px] border border-slate-100 bg-white shadow-sm">
          <div className="px-8 py-7 border-b border-slate-50">
            <SurfaceHeader
              title={`${stationLabel} Revenue Ledger`}
              description="Revenue and transaction volume per node"
              meta={<InfoChip>{reports?.salesByOutlet?.length ?? 0} {stationLabel.toLowerCase()}s</InfoChip>}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse">
              <thead>
                <tr className="bg-slate-50/50">
                  {[`${stationLabel.toUpperCase()}`, "TICKET REVENUE", "TRANSACTIONS"].map((heading) => (
                    <th key={heading} className="px-8 py-5 text-left text-[0.7rem] font-black uppercase tracking-[0.2em] text-slate-400">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {(reports?.salesByOutlet ?? []).map((row: SalesByOutletRow) => (
                  <tr key={row.name} className="hover:bg-slate-50/30 transition-colors">
                    <td className="px-8 py-5 text-[0.95rem] font-bold text-slate-900">{row.name}</td>
                    <td className="px-8 py-5 text-[0.95rem] font-black text-blue-600">{formatMoney(row.amount)}</td>
                    <td className="px-8 py-5 text-[0.95rem] font-bold text-slate-500">{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="overflow-hidden rounded-[32px] border border-slate-100 bg-white shadow-sm">
          <div className="px-8 py-7 border-b border-slate-50">
            <SurfaceHeader
              title="Package Performance"
              description="High-velocity units and revenue drivers"
              meta={<InfoChip>{topProduct ? `Top: ${topProduct.name}` : "No package data"}</InfoChip>}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse">
              <thead>
                <tr className="bg-slate-50/50">
                  {[
                    "TICKET / PACKAGE",
                    "UNITS SOLD",
                    "REVENUE",
                    ...(canViewProfit ? ["PROFIT"] : []),
                  ].map((heading) => (
                    <th key={heading} className="px-8 py-5 text-left text-[0.7rem] font-black uppercase tracking-[0.2em] text-slate-400">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {(reports?.productPerformance ?? []).map((row: ProductPerformanceRow) => (
                  <tr key={row.name} className="hover:bg-slate-50/30 transition-colors">
                    <td className="px-8 py-5 text-[0.95rem] font-bold text-slate-900">{row.name}</td>
                    <td className="px-8 py-5 text-[0.95rem] font-bold text-slate-500">{row.quantity}</td>
                    <td className="px-8 py-5 text-[0.95rem] font-black text-blue-600">{formatMoney(row.amount)}</td>
                    {canViewProfit ? (
                      <td className="px-8 py-5 text-[0.95rem] font-black text-green-600">{formatMoney(row.profit)}</td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    </div>
  );
}

