"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Package, TrendingUp, AlertTriangle, Clock } from "lucide-react";
import { formatCurrency } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

const mockDashboardSummary = {
  totalSKUs: 12,
  totalStockValue: 168750000,
  totalStockValueCurrency: "SLL" as const,
  lowStockItems: 4,
  pendingOrders: 3,
};

const cards = [
  {
    title: "Total SKUs",
    value: mockDashboardSummary.totalSKUs.toString(),
    change: "+2 this month",
    icon: Package,
    iconColor: "text-chart-2",
    iconBg: "bg-chart-2/10",
  },
  {
    title: "Stock Value",
    value: formatCurrency(
      mockDashboardSummary.totalStockValue,
      mockDashboardSummary.totalStockValueCurrency
    ),
    change: "+12% from last month",
    icon: TrendingUp,
    iconColor: "text-primary",
    iconBg: "bg-primary/10",
  },
  {
    title: "Low Stock Items",
    value: mockDashboardSummary.lowStockItems.toString(),
    change: "Requires attention",
    icon: AlertTriangle,
    iconColor: "text-warning-foreground",
    iconBg: "bg-warning/20",
  },
  {
    title: "Pending Orders",
    value: mockDashboardSummary.pendingOrders.toString(),
    change: "2 arriving today",
    icon: Clock,
    iconColor: "text-muted-foreground",
    iconBg: "bg-secondary",
  },
];

export function SummaryCards() {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      {cards.map((card) => (
        <Card key={card.title} className="border bg-card min-w-0 overflow-hidden">
          <CardContent className="p-4 lg:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-muted-foreground uppercase tracking-wide">
                {card.title}
              </span>
              <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg", card.iconBg)}>
                <card.icon className={cn("h-4 w-4", card.iconColor)} />
              </div>
            </div>
            <p className="mt-2 text-xl font-semibold tracking-tight text-foreground lg:text-2xl truncate" title={card.value}>
              {card.value}
            </p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              {card.change}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

