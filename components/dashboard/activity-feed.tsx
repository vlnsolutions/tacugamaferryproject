"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
} from "lucide-react";
import type { RecentActivity } from "@/lib/types";
import { cn } from "@/lib/utils";

const mockRecentActivity = [
  {
    id: "act-001",
    message: "100 bags of Portland Cement received from West Africa Trading Co.",
    timestamp: "2025-02-28T14:30:00Z",
    type: "success",
  },
  {
    id: "act-002",
    message: "Local Rice 25kg is running low (12 bags remaining)",
    timestamp: "2025-02-28T11:00:00Z",
    type: "warning",
  },
  {
    id: "act-003",
    message: "5 bundles of Zinc Sheets adjusted - Damaged during transport",
    timestamp: "2025-02-27T16:00:00Z",
    type: "error",
  },
  {
    id: "act-004",
    message: "10 Jerrycans of Cooking Oil transferred to Bo Branch Store",
    timestamp: "2025-02-27T09:00:00Z",
    type: "info",
  },
  {
    id: "act-005",
    message: "Generator 5KVA is running low (3 units remaining)",
    timestamp: "2025-02-26T15:30:00Z",
    type: "warning",
  },
  {
    id: "act-006",
    message: "LED Bulb 12W is out of stock",
    timestamp: "2025-02-24T11:00:00Z",
    type: "error",
  },
] as const;

const iconMap: Record<RecentActivity["type"], typeof Info> = {
  info: Info,
  warning: AlertTriangle,
  success: CheckCircle2,
  error: XCircle,
};

const colorMap: Record<RecentActivity["type"], string> = {
  info: "text-chart-2",
  warning: "text-warning-foreground",
  success: "text-primary",
  error: "text-destructive",
};

const dotMap: Record<RecentActivity["type"], string> = {
  info: "bg-chart-2",
  warning: "bg-warning-foreground",
  success: "bg-primary",
  error: "bg-destructive",
};

function formatTimeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHrs < 1) return "Just now";
  if (diffHrs < 24) return diffHrs + "h ago";
  const diffDays = Math.floor(diffHrs / 24);
  return diffDays + "d ago";
}

export function ActivityFeed() {
  return (
    <Card className="flex flex-col border bg-card">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-[13px] font-semibold text-foreground">
            Recent Activity
          </CardTitle>
          <span className="text-[11px] text-muted-foreground">
            {mockRecentActivity.length} events
          </span>
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-0">
        <ScrollArea className="h-[260px]">
          <ul className="flex flex-col">
            {mockRecentActivity.map((activity, i) => {
              const Icon = iconMap[activity.type];
              return (
                <li
                  key={activity.id}
                  className={cn(
                    "flex items-start gap-3 px-5 py-3",
                    i !== mockRecentActivity.length - 1 && "border-b"
                  )}
                >
                  <div className="mt-0.5 shrink-0">
                    <Icon className={cn("h-3.5 w-3.5", colorMap[activity.type])} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] leading-relaxed text-foreground">
                      {activity.message}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {formatTimeAgo(activity.timestamp)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

