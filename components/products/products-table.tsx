"use client";

import { useState, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Search, ArrowUpDown, Plus } from "lucide-react";
import { mockProducts, productCategories } from "@/lib/mock-data";
import type { Product } from "@/lib/types";
import { StatusBadge } from "@/components/status-badge";
import { AddProductModal } from "./add-product-modal";
import { cn } from "@/lib/utils";

type SortField = "sku" | "name" | "qtyOnHand" | "category";
type SortDir = "asc" | "desc";

export function ProductsTable() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [addOpen, setAddOpen] = useState(false);

  const filtered = useMemo(() => {
    let items = [...mockProducts];

    if (search) {
      const q = search.toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }

    if (categoryFilter !== "all") {
      items = items.filter((p) => p.category === categoryFilter);
    }

    if (statusFilter !== "all") {
      items = items.filter((p) => p.status === statusFilter);
    }

    items.sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortDir === "asc" ? aVal - bVal : bVal - aVal;
      }
      const aStr = String(aVal).toLowerCase();
      const bStr = String(bVal).toLowerCase();
      return sortDir === "asc"
        ? aStr.localeCompare(bStr)
        : bStr.localeCompare(aStr);
    });

    return items;
  }, [search, categoryFilter, statusFilter, sortField, sortDir]);

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  }

  function SortButton({
    field,
    children,
  }: {
    field: SortField;
    children: React.ReactNode;
  }) {
    const isActive = sortField === field;
    return (
      <button
        className={cn(
          "flex items-center gap-1 text-[12px] font-medium transition-colors",
          isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
        )}
        onClick={() => toggleSort(field)}
        type="button"
      >
        {children}
        <ArrowUpDown className={cn("h-3 w-3", isActive ? "opacity-100" : "opacity-40")} />
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-[13px]"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[150px] h-9 text-[13px]">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {productCategories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[130px] h-9 text-[13px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="in_stock">In Stock</SelectItem>
              <SelectItem value="low_stock">Low Stock</SelectItem>
              <SelectItem value="out_of_stock">Out of Stock</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => setAddOpen(true)} size="sm" className="h-9 text-[13px]">
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            Add Product
          </Button>
        </div>
      </div>

      {/* Table */}
      <Card className="border bg-card overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent bg-secondary/50">
                <TableHead className="h-10">
                  <SortButton field="sku">SKU</SortButton>
                </TableHead>
                <TableHead className="h-10">
                  <SortButton field="name">Name</SortButton>
                </TableHead>
                <TableHead className="hidden sm:table-cell h-10">
                  <SortButton field="category">Category</SortButton>
                </TableHead>
                <TableHead className="hidden md:table-cell h-10 text-[12px] font-medium text-muted-foreground">
                  Unit
                </TableHead>
                <TableHead className="text-right h-10">
                  <div className="flex justify-end">
                    <SortButton field="qtyOnHand">Qty</SortButton>
                  </div>
                </TableHead>
                <TableHead className="hidden lg:table-cell text-right h-10 text-[12px] font-medium text-muted-foreground">
                  Reorder Pt
                </TableHead>
                <TableHead className="h-10 text-[12px] font-medium text-muted-foreground">
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center">
                    <div className="flex flex-col items-center gap-1.5">
                      <p className="text-[13px] font-medium text-foreground">No products found</p>
                      <p className="text-[12px] text-muted-foreground">Try adjusting your search or filters</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((product: Product) => (
                  <TableRow key={product.id} className="group">
                    <TableCell className="font-mono text-[12px] text-muted-foreground">
                      {product.sku}
                    </TableCell>
                    <TableCell className="text-[13px] font-medium text-foreground">
                      {product.name}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-[13px] text-muted-foreground">
                      {product.category}
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-[13px] text-muted-foreground">
                      {product.unit}
                    </TableCell>
                    <TableCell className="text-right text-[13px] font-medium tabular-nums text-foreground">
                      {product.qtyOnHand.toLocaleString()}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-right text-[13px] text-muted-foreground tabular-nums">
                      {product.reorderPoint.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={product.status} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <p className="text-[12px] text-muted-foreground">
        Showing {filtered.length} of {mockProducts.length} products
      </p>

      <AddProductModal open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}

