"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  FileText,
  Search,
  Download
} from "lucide-react";
import { toast } from "sonner";
import { ExportMenuButton } from "@/components/export-menu-button";
import { useAuth } from "@/components/auth-provider";
import { PageIntro, InfoChip } from "@/components/page-system";
import { 
  fetchReports, 
  fetchSales, 
  fetchStockMovements, 
  fetchAuditLogs,
  type ReportsPayload 
} from "@/lib/client/ticketing-api";
import type { SaleRecord, StockMovement, AuditLog } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useTenant } from "@/hooks/use-tenant";

type ReportType = "sales" | "product" | "closing" | "today" | "purchase" | "profit" | "ticketing" | "reconciliation" | "audit";

function formatMoney(value: number) {
  return `SLE ${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function ReportsPage() {
  const { user } = useAuth();
  const { activeTenant } = useTenant();
  const searchParams = useSearchParams();
  const typeParam = searchParams.get("type") as ReportType;
  
  const [selectedReport, setSelectedReport] = useState<ReportType>(typeParam || "sales");
  const [reportsData, setReportsData] = useState<ReportsPayload | null>(null);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Filtering states
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    if (typeParam && typeParam !== selectedReport) {
      setSelectedReport(typeParam);
      setSearch("");
    }
  }, [typeParam]);

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const [reports, allSales, allMovements, allAuditLogs] = await Promise.all([
          fetchReports(),
          fetchSales(),
          fetchStockMovements(),
          fetchAuditLogs()
        ]);
        setReportsData(reports);
        setSales(allSales);
        setMovements(allMovements);
        setAuditLogs(allAuditLogs);
      } catch (error) {
        toast.error("Failed to load reporting data.");
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [activeTenant?.id]);

  const canViewProfit = user?.role === "super_admin";

  // --- Filtering Logic ---
  const filteredData = useMemo(() => {
    const query = search.toLowerCase();
    
    const isWithinDateRange = (dateStr: string) => {
      if (!startDate && !endDate) return true;
      const d = new Date(dateStr);
      d.setHours(0,0,0,0);
      if (startDate) {
        const s = new Date(startDate);
        s.setHours(0,0,0,0);
        if (d < s) return false;
      }
      if (endDate) {
        const e = new Date(endDate);
        e.setHours(0,0,0,0);
        if (d > e) return false;
      }
      return true;
    };

    switch (selectedReport) {
      case "sales":
        return sales.filter(s => 
          (s.saleNumber.toLowerCase().includes(query) || s.productName.toLowerCase().includes(query) || s.soldBy.toLowerCase().includes(query)) &&
          isWithinDateRange(s.soldAt)
        );
      case "product":
        return (reportsData?.productPerformance ?? []).filter(p => 
          p.name.toLowerCase().includes(query)
        );
      case "closing":
        return (reportsData?.stockReport ?? []).filter(s => 
          s.name.toLowerCase().includes(query) || s.model.toLowerCase().includes(query)
        );
      case "today": {
        const today = new Date().toISOString().split('T')[0];
        return {
          sales: sales.filter(s => s.soldAt.startsWith(today) && (s.productName.toLowerCase().includes(query) || s.saleNumber.toLowerCase().includes(query))),
          movements: movements.filter(m => m.date.startsWith(today) && (m.productName.toLowerCase().includes(query) || m.reference.toLowerCase().includes(query)))
        };
      }
      case "purchase":
        return movements.filter(m => 
          (m.type === "RECEIPT" || m.type === "TRANSFER") &&
          (m.productName.toLowerCase().includes(query) || m.reference.toLowerCase().includes(query)) &&
          isWithinDateRange(m.date)
        );
      case "profit":
        return (reportsData?.productPerformance ?? []).filter(p => 
          p.name.toLowerCase().includes(query)
        );
      case "ticketing":
        return reportsData?.ticketing || { tripRevenue: [], vesselRevenue: [], occupancy: [] };
      case "reconciliation":
        return reportsData?.reconciliation || [];
      case "audit":
        return auditLogs.filter(l => 
          (l.action.toLowerCase().includes(query) || l.entityType.toLowerCase().includes(query) || l.ipAddress?.includes(query)) &&
          isWithinDateRange(l.createdAt)
        );
      default:
        return [];
    }
  }, [selectedReport, search, startDate, endDate, sales, movements, reportsData]);

  // --- Export Logic ---
  const exportProps = useMemo(() => {
    let columns: any[] = [];
    let rows: any[] = [];
    let fileName = `report-${selectedReport}`;

    switch (selectedReport) {
      case "sales":
        columns = [
          { key: "saleNumber", label: "Sale #" },
          { key: "date", label: "Date" },
          { key: "productName", label: "Product" },
          { key: "quantity", label: "Quantity" },
          { key: "total", label: "Total" },
          { key: "paymentType", label: "Payment" },
          { key: "soldBy", label: "Sold By" },
        ];
        rows = (filteredData as SaleRecord[]).map(s => ({
          ...s,
          date: new Date(s.soldAt).toLocaleDateString(),
          total: formatMoney(s.total),
          paymentType: s.paymentType.replace('_', ' ').toUpperCase()
        }));
        break;
      case "product":
        columns = [
          { key: "name", label: "Product" },
          { key: "quantity", label: "Units Sold" },
          { key: "amount", label: "Revenue" },
        ];
        rows = (filteredData as any[]).map(p => ({
          ...p,
          amount: formatMoney(p.amount)
        }));
        break;
      case "closing":
        columns = [
          { key: "name", label: "Product" },
          { key: "model", label: "Model" },
          { key: "stock", label: "Closing Stock" },
          { key: "stockSalePrice", label: "Valuation (Sales)" },
          { key: "stockPurchasePrice", label: "Valuation (Purchase)" },
        ];
        rows = (filteredData as any[]).map(s => ({
          ...s,
          stockSalePrice: formatMoney(s.stockSalePrice),
          stockPurchasePrice: formatMoney(s.stockPurchasePrice)
        }));
        break;
      case "today": {
        const data = filteredData as any;
        columns = [{ key: "type", label: "Type" }, { key: "detail", label: "Detail" }, { key: "value", label: "Value" }];
        rows = [
            ...data.sales.map((s: any) => ({ type: "SALE", detail: s.productName, value: formatMoney(s.total) })),
            ...data.movements.map((m: any) => ({ type: m.type, detail: m.productName, value: `${m.qty} units` }))
        ];
        break;
      }
      case "purchase":
        columns = [
          { key: "reference", label: "Reference" },
          { key: "date", label: "Date" },
          { key: "productName", label: "Product" },
          { key: "qty", label: "Quantity" },
          { key: "recordedBy", label: "Recorded By" },
        ];
        rows = (filteredData as StockMovement[]).map(m => ({
          ...m,
          date: new Date(m.date).toLocaleDateString()
        }));
        break;
      case "profit":
        columns = [
          { key: "name", label: "Product" },
          { key: "amount", label: "Revenue" },
          { key: "profit", label: "Gross Profit" },
          { key: "margin", label: "Margin %" },
        ];
        rows = (filteredData as any[]).map(p => ({
          ...p,
          amount: formatMoney(p.amount),
          profit: formatMoney(p.profit),
          margin: `${((p.profit / p.amount) * 100).toFixed(1)}%`
        }));
        break;
      case "reconciliation":
        columns = [
          { key: "method", label: "Payment Method" },
          { key: "count", label: "Tx Count" },
          { key: "amount", label: "Total Collected" },
        ];
        rows = (filteredData as any[]).map(r => ({
          ...r,
          amount: formatMoney(r.amount)
        }));
        break;
    }

    return { columns, rows, fileName, title: fileName.toUpperCase().replace('-', ' ') };
  }, [selectedReport, filteredData]);

  const renderReportContent = () => {
    if (isLoading) return <div className="p-12 text-center text-slate-500 font-bold">Generating report...</div>;
    if (!reportsData) return <div className="p-12 text-center text-slate-500 font-bold">No report data available.</div>;

    switch (selectedReport) {
      case "sales":
        return <SalesReportView data={filteredData as SaleRecord[]} />;
      case "product":
        return <ProductReportView data={filteredData as any[]} />;
      case "closing":
        return <ClosingReportView data={filteredData as any[]} />;
      case "today":
        return <TodayReportView data={filteredData as any} />;
      case "purchase":
        return <PurchaseReportView data={filteredData as StockMovement[]} />;
      case "profit":
        return <ProfitReportView data={filteredData as any[]} canViewProfit={canViewProfit} />;
      case "ticketing":
        return <TicketingReportView data={filteredData as any} />;
      case "reconciliation":
        return <ReconciliationReportView data={filteredData as any[]} />;
      case "audit":
        return <AuditLogReportView data={filteredData as AuditLog[]} />;
      default:
        return null;
    }
  };

  const reportTitle = {
    sales: activeTenant?.slug === 'ferry' ? "Vessel Ticket Ledger" : "Comprehensive Ticket Ledger",
    product: "Service Line Performance Analysis",
    closing: "Asset & Resource Valuation",
    today: "Daily Command Summary",
    purchase: "Supply & Procurement Log",
    profit: "Revenue & Yield Analysis",
    ticketing: "Fleet & Trip Performance",
    reconciliation: "Financial Settlement",
    audit: "Operational Security Trail",
  }[selectedReport];

  return (
    <div className="flex flex-col gap-8 pb-12">
      <PageIntro
        eyebrow={<><FileText className="h-3.5 w-3.5" /> Intelligence Center</>}
        title={reportTitle}
        description="Consolidated performance reports, revenue reconciliation, and boarding manifest analytics."
      />

      {/* Filters Bar */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search in ${selectedReport} report...`}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm font-medium outline-none transition-colors focus:border-blue-500 shadow-sm"
          />
        </div>

        {selectedReport !== "today" && (
          <>
            <div className="flex items-center bg-white border border-slate-200 rounded-xl px-3 shadow-sm focus-within:border-blue-500 transition-colors">
              <span className="text-[0.7rem] font-black text-slate-400 uppercase tracking-widest mr-2 pr-2 border-r border-slate-100">From</span>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-11 bg-transparent text-sm font-bold outline-none" />
            </div>
            <div className="flex items-center bg-white border border-slate-200 rounded-xl px-3 shadow-sm focus-within:border-blue-500 transition-colors">
              <span className="text-[0.7rem] font-black text-slate-400 uppercase tracking-widest mr-2 pr-2 border-r border-slate-100">To</span>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-11 bg-transparent text-sm font-bold outline-none" />
            </div>
          </>
        )}
      </div>

      <div className="rounded-[32px] border border-slate-100 bg-white p-8 shadow-sm">
        <div className="flex items-center justify-between mb-8">
            <h2 className="text-[1.25rem] font-bold tracking-tight text-[#0f172a]">Live Data Stream</h2>
            <div className="flex items-center gap-3">
                <InfoChip>{isLoading ? "Updating..." : "Synchronized"}</InfoChip>
                {exportProps.columns.length > 0 && (
                   <ExportMenuButton {...exportProps} />
                )}
            </div>
        </div>

        <div className="mt-6 border rounded-2xl overflow-hidden border-slate-100">
            {renderReportContent()}
        </div>
      </div>
    </div>
  );
}

// --- Specialized Report Views ---

function SalesReportView({ data }: { data: SaleRecord[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border-collapse">
        <thead>
          <tr className="bg-slate-50/50">
            {["Sale #", "Date", "Product", "Qty", "Total", "Payment", "Sold By"].map((h) => (
              <th key={h} className="px-6 py-4 text-left text-[0.7rem] font-black uppercase tracking-[0.2em] text-slate-400">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {data.length === 0 ? (
             <tr><td colSpan={7} className="px-6 py-12 text-center text-slate-400 font-bold italic">No sales found matching filters.</td></tr>
          ) : data.map((s) => (
            <tr key={s.id} className="hover:bg-slate-50/30 transition-colors">
              <td className="px-6 py-4 text-sm font-bold text-slate-900">{s.saleNumber}</td>
              <td className="px-6 py-4 text-sm text-slate-500">{new Date(s.soldAt).toLocaleDateString()}</td>
              <td className="px-6 py-4 text-sm font-bold text-slate-900">{s.productName}</td>
              <td className="px-6 py-4 text-sm font-bold text-slate-500">{s.quantity}</td>
              <td className="px-6 py-4 text-sm font-black text-blue-600">{formatMoney(s.total)}</td>
              <td className="px-6 py-4 text-[0.7rem] font-black uppercase text-slate-400">{s.paymentType.replace('_', ' ')}</td>
              <td className="px-6 py-4 text-sm font-bold text-slate-900">{s.soldBy}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProductReportView({ data }: { data: any[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border-collapse">
        <thead>
          <tr className="bg-slate-50/50">
            {["Product Name", "Units Sold", "Total Revenue", "Avg Price"].map((h) => (
              <th key={h} className="px-6 py-4 text-left text-[0.7rem] font-black uppercase tracking-[0.2em] text-slate-400">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {data.map((p) => (
            <tr key={p.name} className="hover:bg-slate-50/30 transition-colors">
              <td className="px-6 py-4 text-sm font-bold text-slate-900">{p.name}</td>
              <td className="px-6 py-4 text-sm font-bold text-slate-500">{p.quantity}</td>
              <td className="px-6 py-4 text-sm font-black text-blue-600">{formatMoney(p.amount)}</td>
              <td className="px-6 py-4 text-sm text-slate-500">{formatMoney(p.amount / p.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ClosingReportView({ data }: { data: any[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border-collapse">
        <thead>
          <tr className="bg-slate-50/50">
            {["Product", "Model", "Closing Stock", "Valuation (Sales)", "Valuation (Purchase)"].map((h) => (
              <th key={h} className="px-6 py-4 text-left text-[0.7rem] font-black uppercase tracking-[0.2em] text-slate-400">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {data.map((s) => (
            <tr key={s.name} className="hover:bg-slate-50/30 transition-colors">
              <td className="px-6 py-4 text-sm font-bold text-slate-900">{s.name}</td>
              <td className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-tighter">{s.model}</td>
              <td className="px-6 py-4 text-sm font-black text-slate-900">
                <span className={cn(
                   "px-2.5 py-1 rounded-md font-black",
                   s.stock <= 0 ? "bg-red-50 text-red-600" : "bg-blue-50 text-blue-600"
                )}>
                  {s.stock}
                </span>
              </td>
              <td className="px-6 py-4 text-sm font-black text-blue-600">{formatMoney(s.stockSalePrice)}</td>
              <td className="px-6 py-4 text-sm font-black text-amber-600">{formatMoney(s.stockPurchasePrice)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TodayReportView({ data }: { data: { sales: SaleRecord[], movements: StockMovement[] } }) {
  const totalSales = data.sales.reduce((sum, s) => sum + s.total, 0);

  return (
    <div className="p-8 space-y-10">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="rounded-3xl bg-blue-50/50 p-7 border border-blue-100">
            <p className="text-[0.7rem] font-black text-blue-400 uppercase tracking-[0.2em]">Revenue Today</p>
            <p className="mt-2 text-[1.75rem] font-black text-blue-700">{formatMoney(totalSales)}</p>
        </div>
        <div className="rounded-3xl bg-green-50/50 p-7 border border-green-100">
            <p className="text-[0.7rem] font-black text-green-400 uppercase tracking-[0.2em]">Sales Recorded</p>
            <p className="mt-2 text-[1.75rem] font-black text-green-700">{data.sales.length}</p>
        </div>
        <div className="rounded-3xl bg-amber-50/50 p-7 border border-amber-100">
            <p className="text-[0.7rem] font-black text-amber-400 uppercase tracking-[0.2em]">Stock Actions</p>
            <p className="mt-2 text-[1.75rem] font-black text-amber-700">{data.movements.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
              <h3 className="text-[0.7rem] font-black text-slate-400 uppercase tracking-widest pl-2">Recent Sales</h3>
              <div className="space-y-2.5">
                  {data.sales.slice(0, 8).map((s, i) => (
                      <div key={i} className="flex items-center justify-between p-4 border rounded-2xl border-slate-50 bg-slate-50/30 hover:bg-white hover:border-slate-100 transition-all">
                          <div className="flex flex-col">
                              <span className="text-[0.85rem] font-bold text-slate-900">{s.productName}</span>
                              <span className="text-[0.65rem] font-black text-slate-400 uppercase tracking-tighter">{s.saleNumber}</span>
                          </div>
                          <span className="text-[0.9rem] font-black text-blue-600">{formatMoney(s.total)}</span>
                      </div>
                  ))}
                  {data.sales.length === 0 && <p className="text-sm text-slate-400 font-bold italic p-4">No sales recorded yet today.</p>}
              </div>
          </div>
          <div className="space-y-4">
              <h3 className="text-[0.7rem] font-black text-slate-400 uppercase tracking-widest pl-2">Stock Movements</h3>
              <div className="space-y-2.5">
                  {data.movements.slice(0, 8).map((m, i) => (
                      <div key={i} className="flex items-center justify-between p-4 border rounded-2xl border-slate-50 bg-slate-50/30 hover:bg-white hover:border-slate-100 transition-all">
                          <div className="flex flex-col">
                              <span className="text-[0.85rem] font-bold text-slate-900">{m.productName}</span>
                              <span className="text-[0.65rem] font-black text-slate-400 uppercase tracking-tighter">{m.type} • {m.reference}</span>
                          </div>
                          <span className={cn(
                              "text-[0.9rem] font-black",
                              m.qty > 0 ? "text-green-600" : "text-red-600"
                          )}>
                              {m.qty > 0 ? '+' : ''}{m.qty}
                          </span>
                      </div>
                  ))}
                  {data.movements.length === 0 && <p className="text-sm text-slate-400 font-bold italic p-4">No movements recorded yet today.</p>}
              </div>
          </div>
      </div>
    </div>
  );
}

function PurchaseReportView({ data }: { data: StockMovement[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border-collapse">
        <thead>
          <tr className="bg-slate-50/50">
            {["Reference", "Date", "Product", "Quantity", "Recorded By"].map((h) => (
              <th key={h} className="px-6 py-4 text-left text-[0.7rem] font-black uppercase tracking-[0.2em] text-slate-400">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {data.map((r) => (
            <tr key={r.id} className="hover:bg-slate-50/30 transition-colors">
              <td className="px-6 py-4 text-sm font-bold text-slate-900">{r.reference}</td>
              <td className="px-6 py-4 text-sm text-slate-500">{new Date(r.date).toLocaleDateString()}</td>
              <td className="px-6 py-4 text-sm font-bold text-slate-900">{r.productName}</td>
              <td className="px-6 py-4 text-sm font-black text-green-600">+{r.qty}</td>
              <td className="px-6 py-4 text-sm font-bold text-slate-500">{r.recordedBy}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProfitReportView({ data, canViewProfit }: { data: any[], canViewProfit: boolean }) {
  if (!canViewProfit) return <div className="p-12 text-center text-red-500 font-bold italic">Access Denied: Profit data is restricted to administrators.</div>;

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border-collapse">
        <thead>
          <tr className="bg-slate-50/50">
            {["Product", "Revenue", "Gross Profit", "Margin"].map((h) => (
              <th key={h} className="px-6 py-4 text-left text-[0.7rem] font-black uppercase tracking-[0.2em] text-slate-400">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {data.map((p) => {
            const margin = p.amount > 0 ? (p.profit / p.amount) * 100 : 0;
            return (
              <tr key={p.name} className="hover:bg-slate-50/30 transition-colors">
                <td className="px-6 py-4 text-sm font-bold text-slate-900">{p.name}</td>
                <td className="px-6 py-4 text-sm font-bold text-slate-500">{formatMoney(p.amount)}</td>
                <td className="px-6 py-4 text-sm font-black text-green-600">{formatMoney(p.profit)}</td>
                <td className="px-6 py-4">
                  <span className={cn(
                    "px-3 py-1 rounded-full text-[0.75rem] font-black",
                    margin > 20 ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"
                  )}>
                    {margin.toFixed(1)}%
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function TicketingReportView({ data }: { data: any }) {
  if (!data || !data.tripRevenue) {
    return (
      <div className="p-12 text-center">
        <p className="text-slate-400 font-bold italic">No ticketing data available for this period.</p>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Revenue by Trip */}
        <div className="space-y-4">
          <h3 className="text-[0.7rem] font-black text-slate-400 uppercase tracking-widest pl-2">Revenue by Service Line / Route</h3>
          <div className="space-y-3">
            {data.tripRevenue.map((trip: any, i: number) => (
              <div key={i} className="flex items-center justify-between p-5 border rounded-2xl border-slate-50 bg-slate-50/30 hover:bg-white hover:shadow-md transition-all">
                <div>
                  <p className="text-[0.9rem] font-black text-slate-900">{trip.route_name}</p>
                  <p className="text-[0.65rem] font-bold text-slate-400 uppercase">{trip.tickets_sold} Tickets Issued</p>
                </div>
                <span className="text-[1.1rem] font-black text-blue-600">{formatMoney(Number(trip.revenue))}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Revenue by Vessel */}
        <div className="space-y-4">
          <h3 className="text-[0.7rem] font-black text-slate-400 uppercase tracking-widest pl-2">Fleet Revenue Contribution</h3>
          <div className="space-y-3">
            {data.vesselRevenue.map((vessel: any, i: number) => (
              <div key={i} className="flex items-center justify-between p-5 border rounded-2xl border-slate-50 bg-slate-50/30 hover:bg-white hover:shadow-md transition-all">
                <div className="flex items-center gap-3">
                   <div className="h-10 w-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 font-bold"># {i+1}</div>
                   <p className="text-[0.9rem] font-black text-slate-900">{vessel.name}</p>
                </div>
                <span className="text-[1.1rem] font-black text-green-600">{formatMoney(Number(vessel.revenue))}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Occupancy Chart Placeholder Logic */}
      <div className="space-y-4 pt-4 border-t border-slate-50">
          <h3 className="text-[0.7rem] font-black text-slate-400 uppercase tracking-widest pl-2">Occupancy & Utilization Rates</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {data.occupancy.slice(0, 4).map((trip: any, i: number) => {
              const occ = Math.round((trip.booked_count / trip.capacity) * 100);
              return (
                <div key={i} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                  <div className="flex justify-between items-start">
                    <p className="text-[0.65rem] font-black text-slate-400 uppercase tracking-tight truncate w-32">{trip.route_name}</p>
                    <span className={cn("text-xs font-black", occ > 80 ? "text-rose-500" : "text-blue-600")}>{occ}%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-50 rounded-full overflow-hidden">
                    <div className={cn("h-full", occ > 80 ? "bg-rose-500" : "bg-blue-500")} style={{ width: `${occ}%` }} />
                  </div>
                  <p className="text-[0.6rem] font-bold text-slate-400">{trip.booked_count} / {trip.capacity} Seats Filled</p>
                </div>
              );
            })}
          </div>
      </div>
    </div>
  );
}

function ReconciliationReportView({ data }: { data: any[] }) {
  const totals = useMemo(() => {
    if (!data || data.length === 0) return { count: 0, amount: 0 };
    return data.reduce((acc, curr) => {
      acc.count += (curr.count || 0);
      acc.amount += (curr.amount || 0);
      return acc;
    }, { count: 0, amount: 0 });
  }, [data]);

  if (!data || data.length === 0) {
    return (
      <div className="p-12 text-center">
        <p className="text-slate-400 font-bold italic">No financial reconciliation data available for the selected period.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {data.map((item) => (
          <div key={item.method} className="bg-slate-50 p-6 rounded-2xl border border-slate-100 flex flex-col gap-2">
            <span className="text-[0.65rem] font-black text-slate-400 uppercase tracking-widest">{item.method.replace('_', ' ')}</span>
            <div className="flex justify-between items-end">
              <span className="text-xl font-black text-slate-900">{formatMoney(item.amount)}</span>
              <span className="text-xs font-bold text-slate-400">{item.count} Tx</span>
            </div>
          </div>
        ))}
        <div className="bg-blue-600 p-6 rounded-2xl text-white flex flex-col gap-2 shadow-lg shadow-blue-200">
           <span className="text-[0.65rem] font-black text-blue-200 uppercase tracking-widest">Total Reconciliation</span>
           <div className="flex justify-between items-end">
             <span className="text-xl font-black">{formatMoney(totals.amount)}</span>
             <span className="text-xs font-bold text-blue-200">{totals.count} Total Tx</span>
           </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-100 overflow-hidden">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-100">
               <th className="px-6 py-4 font-black uppercase text-[0.7rem] text-slate-400 tracking-widest">Payment Provider</th>
               <th className="px-6 py-4 font-black uppercase text-[0.7rem] text-slate-400 tracking-widest text-center">Tx Count</th>
               <th className="px-6 py-4 font-black uppercase text-[0.7rem] text-slate-400 tracking-widest text-right">Total Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {data.map((item) => (
              <tr key={item.method} className="hover:bg-slate-50/30 transition-colors">
                <td className="px-6 py-4 font-bold text-slate-700 capitalize">{item.method.replace('_', ' ')}</td>
                <td className="px-6 py-4 text-center font-medium text-slate-500">{item.count}</td>
                <td className="px-6 py-4 text-right font-black text-slate-900">{formatMoney(item.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AuditLogReportView({ data }: { data: AuditLog[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm border-collapse">
        <thead>
          <tr className="bg-slate-50/50 border-b border-slate-100">
             <th className="px-6 py-4 font-black uppercase text-[0.7rem] text-slate-400 tracking-widest">Time</th>
             <th className="px-6 py-4 font-black uppercase text-[0.7rem] text-slate-400 tracking-widest">Action</th>
             <th className="px-6 py-4 font-black uppercase text-[0.7rem] text-slate-400 tracking-widest">Resource</th>
             <th className="px-6 py-4 font-black uppercase text-[0.7rem] text-slate-400 tracking-widest">User</th>
             <th className="px-6 py-4 font-black uppercase text-[0.7rem] text-slate-400 tracking-widest">IP Address</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {data.map((log) => (
            <tr key={log.id} className="hover:bg-slate-50/30 transition-colors">
              <td className="px-6 py-4 text-slate-500 whitespace-nowrap">
                {new Date(log.createdAt).toLocaleString()}
              </td>
              <td className="px-6 py-4">
                <span className={cn(
                  "px-2 py-0.5 rounded-full text-[0.6rem] font-black uppercase tracking-wider",
                  log.action === 'create' ? "bg-green-100 text-green-700" :
                  log.action === 'delete' ? "bg-rose-100 text-rose-700" : 
                  log.action === 'login' ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"
                )}>
                  {log.action}
                </span>
              </td>
              <td className="px-6 py-4 font-bold text-slate-700 capitalize">
                {log.entityType} <span className="text-[0.6rem] font-normal text-slate-400">({log.entityId?.slice(0, 8)})</span>
              </td>
              <td className="px-6 py-4 font-medium text-slate-600">
                {log.userId?.slice(0, 8) || 'System'}
              </td>
              <td className="px-6 py-4 font-mono text-[0.7rem] text-slate-400">
                {log.ipAddress || '0.0.0.0'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
