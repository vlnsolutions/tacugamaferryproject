import { Badge } from "@/components/ui/badge";
import type { StockStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const statusConfig: Record<
  StockStatus,
  { label: string; dot: string; className: string }
> = {
  in_stock: {
    label: "In Stock",
    dot: "bg-primary",
    className: "bg-primary/8 text-primary border-transparent",
  },
  low_stock: {
    label: "Low Stock",
    dot: "bg-warning-foreground",
    className: "bg-warning/20 text-warning-foreground border-transparent",
  },
  out_of_stock: {
    label: "Out of Stock",
    dot: "bg-destructive",
    className: "bg-destructive/8 text-destructive border-transparent",
  },
};

export function StatusBadge({ status }: { status: StockStatus }) {
  const config = statusConfig[status];
  return (
    <Badge
      variant="outline"
      className={cn("text-[11px] font-medium gap-1.5 py-0.5 px-2", config.className)}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", config.dot)} />
      {config.label}
    </Badge>
  );
}

