"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  DollarSign,
  Package,
  ShoppingCart,
  Store,
  TrendingUp,
  UserRound,
  Users,
  Truck,
  Building2,
  Calendar,
  History,
  CircleAlert,
  ShieldCheck,
  Banknote,
} from "lucide-react";
import { ExportMenuButton } from "@/components/export-menu-button";
import { useAuth } from "@/components/auth-provider";
import { useTenant } from "@/hooks/use-tenant";
import { InfoChip, MetricCard, MetricGrid, type MetricTone, PageIntro } from "@/components/page-system";
import { ReportsOverview } from "@/components/dashboard/reports-overview";
import { fetchDashboardSummary, fetchReports, type ReportsPayload } from "@/lib/client/ticketing-api";
import type { DashboardSummary, Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import Link from "next/link";

function formatMoney(value: number, currency = "SLE") {
  return `${currency}. ${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDetailCount(value: number, singular: string, plural?: string) {
  const label = value === 1 ? singular : (plural ?? `${singular}s`);
  return `${value} ${label}`;
}

function OverviewCard({
  title,
  value,
  detail,
  icon: Icon,
  bgClass,
  textClass,
  iconClass,
}: {
  title: string;
  value: string;
  detail: string;
  icon: any;
  bgClass: string;
  textClass: string;
  iconClass: string;
}) {
  return (
    <Card className={cn("rounded-[24px] border-none shadow-none transition-all duration-300 hover:scale-[1.02]", bgClass)}>
      <CardContent className="flex flex-col p-6 min-h-[180px]">
        <div className={cn("flex h-12 w-12 items-center justify-center rounded-xl mb-6", iconClass)}>
          <Icon className="h-6 w-6" />
        </div>
        <div className="space-y-1.5 flex-1">
          <p className="text-[0.92rem] font-medium text-[#64748b]">{title}</p>
          <div className="flex flex-col min-w-0">
            <p 
              className={cn("mt-2.5 text-[1.85rem] font-bold leading-tight tracking-[-0.04em] truncate sm:break-all sm:whitespace-normal sm:line-clamp-2", textClass)}
              title={value}
            >
              {value}
            </p>
            <p className={cn("mt-auto pt-4 text-[0.84rem] font-medium opacity-80 truncate", textClass)}>
              {detail}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}


export default function DashboardPage() {
  const { user } = useAuth();
  const { activeTenant } = useTenant();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [reports, setReports] = useState<ReportsPayload | null>(null);

  // Redirect to tenant-specific URL if on the root path
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.pathname === "/") {
      const slug = activeTenant?.slug || "tacugama";
      window.location.href = `/${slug}/dashboard`;
    }
  }, [activeTenant]);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [sum, reportsData] = await Promise.all([
          fetchDashboardSummary(activeTenant?.id),
          fetchReports(activeTenant?.id)
        ]);
        setSummary(sum);
        setReports(reportsData);
      } catch (error) {
        toast.error("Failed to sync dashboard updates.");
      }
    }
    loadDashboard();
  }, [activeTenant?.id]);

  const isAdmin = user?.role === "super_admin" || user?.role === "admin";
  const canViewProfit = user?.role === "super_admin";
  const currentCurrency = activeTenant?.pricingConfig?.defaultCurrency || "SLL";

  const ticketingMetrics = useMemo(() => {
    if (!summary) return [];
    const isFerry = activeTenant?.slug === 'ferry';
    
    return [
      { 
        title: isFerry ? "Trips Today" : "Tours Today", 
        value: isFerry ? "24" : "12", 
        detail: isFerry ? "4 vessels active" : "8 tour guides active", 
        icon: isFerry ? Store : UserRound, 
        tone: "blue" 
      },

      { 
        title: "Total Revenue", 
        value: formatMoney(summary.totalRevenue, currentCurrency), 
        detail: "Combined terminal earnings", 
        icon: Banknote, 
        tone: "green" 
      },
      { 
        title: "Boardings Verified", 
        value: "856", 
        detail: "Tickets scanned at gates", 
        icon: ShieldCheck, 
        tone: "amber" 
      },
    ];
  }, [summary, activeTenant, currentCurrency]);

  const inventoryMetrics = useMemo(() => {
    if (!summary) return [];
    return [
      { title: activeTenant?.slug === 'tacugama' ? "Tour Package Types" : "Ticket Categories", value: summary.totalTicketTypes, icon: Boxes, tone: "blue" },
      { title: activeTenant?.slug === 'ferry' ? "Ports & Gates" : "Operational Nodes", value: summary.totalOutlets, icon: Store, tone: "purple" },
      { title: "Manifest Registry", value: summary.totalCustomers, icon: Users, tone: "green" },
      { title: "Operational Roster", value: summary.totalStaff, icon: UserRound, tone: "amber" },
    ];
  }, [summary]);

  return (
    <div className="flex flex-col gap-12 py-4">
      <PageIntro
        title={activeTenant?.slug === 'ferry' ? "Ferry Operations Dashboard" : "Tacugama Ticketing Dashboard"}
        description="Real-time operational metrics and ticketing KPIs"
      />

      <section className="space-y-6">
        <h2 className="text-[1.25rem] font-bold text-[#0f172a]">Command Overview</h2>
        <MetricGrid>
          {ticketingMetrics.map((m) => (
            <MetricCard
              key={m.title}
              label={m.title}
              value={m.value}
              icon={<m.icon className="h-6 w-6" strokeWidth={2.5} />}
              tone={m.tone as MetricTone}
              footer={m.detail}
            />
          ))}
        </MetricGrid>
      </section>

      {isAdmin && (
        <section className="space-y-6">
          <h2 className="text-[1.25rem] font-bold text-[#0f172a]">Network Topology</h2>
          <MetricGrid>
            {inventoryMetrics.map((m) => (
              <MetricCard
                key={m.title}
                label={m.title}
                value={String(m.value)}
                icon={<m.icon className="h-6 w-6" strokeWidth={2.5} />}
                tone={m.tone as MetricTone}
              />
            ))}
          </MetricGrid>
        </section>
      )}

      {/* Low Stock Alerts */}
      {user?.role === "super_admin" && summary && summary.lowStockItems > 0 && (
        <section className="mt-4 p-8 rounded-[32px] bg-red-50 border border-red-100 flex items-center justify-between">
            <div className="flex items-center gap-6">
                <div className="h-14 w-14 rounded-2xl bg-red-100 flex items-center justify-center text-red-600 shadow-sm">
                    <AlertTriangle className="h-7 w-7" />
                </div>
                <div>
                    <h3 className="text-[1.2rem] font-bold text-red-900 leading-tight">Operational Alert</h3>
                    <p className="text-red-700/70 font-medium mt-1">{summary.lowStockItems} retail/supply items are currently low on stock.</p>
                </div>
            </div>
            <Button className="bg-red-600 hover:bg-red-700 text-white rounded-xl h-12 px-8 font-bold" asChild>
                <Link href="/products?filter=low">Resolve Now</Link>
            </Button>
        </section>
      )}

      <ReportsOverview reports={reports} canViewProfit={canViewProfit} />
    </div>
  );
}

