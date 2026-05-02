"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  DollarSign,
  Hash,
  Plus,
  ReceiptText,
  Search,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Printer,
  HandCoins,
  Banknote
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ExportMenuButton } from "@/components/export-menu-button";
import { ActionIconButtons, DeleteRecordDialog, RecordDialog, type RecordField } from "@/components/record-actions";
import { PageIntro, MetricGrid, MetricCard, SurfacePanel, SurfaceHeader, InfoChip, type MetricTone } from "@/components/page-system";
import { useAuth } from "@/components/auth-provider";
import { deleteSale as apiDeleteSale, fetchCustomers, fetchOutlets, fetchProducts, fetchSales, updateSale as apiUpdateSale } from "@/lib/client/ticketing-api";
import { AddSaleDialog } from "@/components/sales/add-sale-dialog";
import { TacugamaAddSaleDialog } from "@/components/tacugama/add-sale-dialog";
import { ReceiptView } from "@/components/sales/receipt-view";
import type { Customer, GuestProfile, Outlet, Product, SaleRecord } from "@/lib/types";
import { cn } from "@/lib/utils";
import { appConfig } from "@/lib/env";
import { useTenant } from "@/hooks/use-tenant";

function formatMoney(value: number) {
  return `SLE. ${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatInputDate(value: string) {
  if (!value) {
    return "";
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

function formatPaymentType(value?: string) {
  switch (value) {
    case "orange_money":
      return "Orange Money";
    case "afri_money":
      return "Afri Money";
    case "other_digital":
      return "Other Digital";
    case "cash":
      return "Cash";
    default:
      return "Not set";
  }
}

export function SalesPage({ apiPath }: { apiPath?: string }) {
  const { user } = useAuth();
  const { activeTenant } = useTenant();
  const [salesRows, setSalesRows] = useState<SaleRecord[]>([]);
  const [customerOptions, setCustomerOptions] = useState<Customer[]>([]);
  const [guestOptions, setGuestOptions] = useState<GuestProfile[]>([]);
  const [productOptions, setProductOptions] = useState<Product[]>([]);
  const [outletOptions, setOutletOptions] = useState<Outlet[]>([]);
  const [search, setSearch] = useState("");
  const [selectedOutlet, setSelectedOutlet] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState<SaleRecord | null>(null);
  const [saleDraft, setSaleDraft] = useState<SaleRecord | null>(null);
  const [saleDialogMode, setSaleDialogMode] = useState<"view" | "edit" | null>(null);
  const [saleToDelete, setSaleToDelete] = useState<SaleRecord | null>(null);
  const canViewProfit = user?.role === "super_admin";
  const canEdit = user?.role === "super_admin" || user?.permissions?.includes("Sales:Edit");
  const canDelete = user?.role === "super_admin" || user?.permissions?.includes("Sales:Delete");

  useEffect(() => {
    let cancelled = false;

    async function loadSales() {
      try {
        const [sales, products, customers, outlets] = await Promise.all([
          fetchSales(activeTenant?.id, apiPath), 
          fetchProducts(activeTenant?.id), 
          fetchCustomers(activeTenant?.id), 
          fetchOutlets(activeTenant?.id)
        ]);
        
        let guests: GuestProfile[] = [];
        if (activeTenant?.id === 'tacugama') {
          try {
            const res = await fetch("/api/tacugama/guests");
            const data = await res.json();
            if (data.ok) guests = data.guests;
          } catch (e) { console.warn("Failed to load guests for sale link", e); }
        }

        if (!cancelled) {
          setSalesRows(sales);
          setProductOptions(products);
          setCustomerOptions(customers);
          setOutletOptions(outlets);
          setGuestOptions(guests);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Failed to load sales.");
        }
      }
    }

    loadSales();

    return () => {
      cancelled = true;
    };
  }, [activeTenant?.id, apiPath]);

  async function refreshSalesData() {
    const [sales, products, customers, outlets] = await Promise.all([
      fetchSales(activeTenant?.id, apiPath), 
      fetchProducts(activeTenant?.id), 
      fetchCustomers(activeTenant?.id), 
      fetchOutlets(activeTenant?.id)
    ]);
    setSalesRows(sales);
    setProductOptions(products);
    setCustomerOptions(customers);
    setOutletOptions(outlets);

    if (activeTenant?.id === 'tacugama') {
      try {
        const res = await fetch("/api/tacugama/guests");
        const data = await res.json();
        if (data.ok) setGuestOptions(data.guests);
      } catch (e) { /* silent */ }
    }
  }

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();

    return salesRows.filter((row) => {
      const matchesSearch =
        !query ||
        row.saleNumber.toLowerCase().includes(query) ||
        (row.customer ?? "").toLowerCase().includes(query) ||
        row.soldBy.toLowerCase().includes(query) ||
        row.productName.toLowerCase().includes(query) ||
        (row.outletName ?? "").toLowerCase().includes(query);

      const matchesOutlet = selectedOutlet === "all" || row.outletId === selectedOutlet;

      const formattedStart = formatInputDate(startDate).toLowerCase();
      const formattedEnd = formatInputDate(endDate).toLowerCase();
      const rowDate = row.dateLabel.toLowerCase();

      const matchesStart = !startDate || rowDate.includes(formattedStart);
      const matchesEnd = !endDate || rowDate.includes(formattedEnd);

      return matchesSearch && matchesOutlet && matchesStart && matchesEnd;
    });
  }, [endDate, salesRows, search, selectedOutlet, startDate]);

  const metrics = useMemo(() => {
    const totalOrders = filteredRows.length;
    const completedRows = filteredRows.filter((row) => row.status !== "standby");
    const totalRevenue = completedRows.reduce((sum, row) => sum + row.total, 0);
    const totalProfit = completedRows.reduce((sum, row) => sum + row.profit, 0);
    const totalItems = completedRows.reduce((sum, row) => sum + row.quantity, 0);
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const standbyOrders = filteredRows.filter((row) => row.status === "standby").length;

    return {
      totalOrders,
      totalRevenue,
      totalProfit,
      totalItems,
      averageOrderValue,
      standbyOrders,
    };
  }, [filteredRows]);

  const summaryCards = [
    {
      label: "Sales Count",
      value: `${metrics.totalOrders}`,
      icon: TrendingUp,
      tone: "blue" as const,
      footer: `${metrics.totalItems} manifest records`,
    },
    {
      label: "Sales Revenue",
      value: formatMoney(metrics.totalRevenue),
      icon: HandCoins,
      tone: "green" as const,
      footer: "Total gross sales recorded",
    },
  ] as const;

  const activeFiltersCount = [search, selectedOutlet !== "all" ? selectedOutlet : "", startDate, endDate].filter(Boolean).length;

  const exportColumns = [
    { key: "saleNumber", label: "Manifest ID" },
    { key: "customer", label: "Passenger" },
    { key: "productName", label: "Ticket Type" },
    { key: "quantity", label: "Quantity" },
    { key: "total", label: "Total" },

    { key: "paymentType", label: "Payment" },
    { key: "outlet", label: "Gate/Outlet" },
    { key: "soldBy", label: "Agent" },
    { key: "status", label: "Boarding Status" },
    { key: "date", label: "Issuance Date" },
  ];

  const exportRows = filteredRows.map((row) => ({
    saleNumber: row.saleNumber,
    customer: row.customer ?? "N/A",
    productName: row.productName,
    quantity: row.quantity,
    total: formatMoney(row.total),

    paymentType: formatPaymentType(row.paymentType),
    outlet: row.outletName ?? "Not assigned",
    soldBy: row.soldBy,
    status: row.status,
    date: row.dateLabel,
  }));

  const saleFields: RecordField[] = saleDialogMode === "edit" && saleDraft
    ? [
        { key: "saleNumber", label: "Manifest ID", value: saleDraft.saleNumber },

        { key: "productName", label: "Product", value: saleDraft.productName },
        { key: "quantity", label: "Quantity", value: saleDraft.quantity, type: "number" },
        { key: "unitPrice", label: "Unit Price", value: saleDraft.unitPrice, type: "number" },
        { key: "total", label: "Total", value: saleDraft.total, type: "number" },

        { key: "soldBy", label: "Sold By", value: saleDraft.soldBy },
        { key: "paymentType", label: "Payment", value: saleDraft.paymentType ?? "cash" },
        { key: "outletName", label: "Gate/Outlet", value: saleDraft.outletName ?? "" },
        { key: "status", label: "Boarding Status", value: saleDraft.status ?? "completed" },
        { key: "memoNumber", label: "Memo", value: saleDraft.memoNumber ?? "" },
        { key: "dateLabel", label: "Date", value: saleDraft.dateLabel },
      ]
    : selectedSale
      ? [
          { key: "saleNumber", label: "Manifest ID", value: selectedSale.saleNumber },

          { key: "productName", label: "Product", value: selectedSale.productName },
          { key: "quantity", label: "Quantity", value: selectedSale.quantity },
          { key: "unitPrice", label: "Unit Price", value: formatMoney(selectedSale.unitPrice) },
          { key: "total", label: "Total", value: formatMoney(selectedSale.total) },

          { key: "soldBy", label: "Sold By", value: selectedSale.soldBy },
          { key: "paymentType", label: "Payment", value: formatPaymentType(selectedSale.paymentType) },
          { key: "outletName", label: "Gate/Outlet", value: selectedSale.outletName ?? "Not assigned" },
          { key: "status", label: "Boarding Status", value: selectedSale.status ?? "completed" },
          { key: "memoNumber", label: "Memo", value: selectedSale.memoNumber ?? "Not set" },
          { key: "dateLabel", label: "Date", value: selectedSale.dateLabel },
        ]
      : [];

  function openSaleDialog(mode: "view" | "edit", sale: SaleRecord) {
    setSelectedSale(sale);
    setSaleDraft(mode === "edit" ? { ...sale } : null);
    setSaleDialogMode(mode);
  }

  function updateSaleDraft(key: string, value: string) {
    setSaleDraft((current) => {
      if (!current) {
        return current;
      }

      if (key === "quantity" || key === "unitPrice" || key === "total" || key === "profit") {
        return { ...current, [key]: Number(value) };
      }

      if (key === "outletName") {
        const outlet = outletOptions.find((entry) => entry.name === value);
        return { ...current, outletName: value, outletId: outlet?.id ?? current.outletId };
      }

      return { ...current, [key]: value };
    });
  }

  async function saveSale() {
    if (!saleDraft) {
      return;
    }

    try {
      const updatedSale = await apiUpdateSale(saleDraft, apiPath);
      setSalesRows((current) => current.map((sale) => (sale.id === updatedSale.id ? updatedSale : sale)));
      setSelectedSale(updatedSale);
      setSaleDialogMode(null);
      setSaleDraft(null);
      toast.success(`Updated ${updatedSale.saleNumber}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update sale.");
    }
  }

  async function deleteSale() {
    if (!saleToDelete) {
      return;
    }

    try {
      await apiDeleteSale(saleToDelete.id, apiPath);
      await refreshSalesData();
      toast.success(`Deleted ${saleToDelete.saleNumber}.`);
      setSaleToDelete(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete sale.");
    }
  }

  function resetFilters() {
    setSearch("");
    setSelectedOutlet("all");
    setStartDate("");
    setEndDate("");
  }

  return (
    <>
      <div className="flex flex-col gap-6">
      <PageIntro
        eyebrow={<><Sparkles className="h-3 w-3" /> Live Issuance Feed</>}
        title="Sales"
        description={activeTenant?.slug === 'ferry' 
          ? "Complete manifest history, vehicle boarding logs, and vessel ticket audit trail."
          : "Full visitor manifest, sanctuary entry logs, and guided tour ticket history."}
        actions={
          <div className="flex items-center gap-3">
            <ExportMenuButton fileName="sales-ledger" title="Sales Ledger" columns={exportColumns} rows={exportRows} />
            <Button type="button" onClick={() => setAddOpen(true)} disabled={productOptions.length === 0}>
              <Plus className="h-4 w-4" />
              New Sale
            </Button>
          </div>
        }
      />

      <MetricGrid>
        {summaryCards.map((card) => (
          <MetricCard
            key={card.label}
            label={card.label}
            value={card.value}
            icon={<card.icon className="h-6 w-6" strokeWidth={2.5} />}
            tone={card.tone}
            footer={card.footer}
          />
        ))}
      </MetricGrid>



      <SurfacePanel className="p-4 lg:p-5">
        <div className="flex flex-col gap-4">
          <SurfaceHeader
            title="Manifest Workspace"
            description="Search, filter, and audit completed boardings."
            meta={
              <>
                <InfoChip>{filteredRows.length} visible sales</InfoChip>
                <InfoChip>{activeFiltersCount} active filters</InfoChip>
              </>
            }
          />

          <div className="flex flex-col xl:flex-row xl:items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by sale number, customer, product, outlet, or sales rep..."
                className="h-10 w-full rounded-[10px] border border-slate-200 bg-white pl-10 pr-4 text-[0.85rem] text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 shadow-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {user?.role === 'super_admin' && (
                <select
                  value={selectedOutlet}
                  onChange={(event) => setSelectedOutlet(event.target.value)}
                  className="h-10 rounded-[10px] border border-slate-200 bg-white px-3 text-[0.85rem] font-medium text-slate-700 outline-none transition-colors focus:border-blue-500 focus:ring-1 focus:ring-blue-500 shadow-sm sm:w-[160px]"
                >
                  <option value="all">All outlets</option>
                  {outletOptions.map((outlet) => (
                    <option key={outlet.id} value={outlet.id}>
                      {outlet.name}
                    </option>
                  ))}
                </select>
              )}

              <div className="relative flex items-center bg-white border border-slate-200 rounded-[10px] shadow-sm focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition-colors">
                <span className="pl-3 pr-2 text-[0.8rem] font-semibold text-slate-500 border-r border-slate-100">From</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  className="h-10 w-[130px] rounded-r-[10px] bg-transparent px-2 text-[0.85rem] font-medium text-slate-700 outline-none"
                />
              </div>

              <div className="relative flex items-center bg-white border border-slate-200 rounded-[10px] shadow-sm focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition-colors">
                <span className="pl-3 pr-2 text-[0.8rem] font-semibold text-slate-500 border-r border-slate-100">To</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                  className="h-10 w-[130px] rounded-r-[10px] bg-transparent px-2 text-[0.85rem] font-medium text-slate-700 outline-none"
                />
              </div>

              <Button type="button" variant="outline" onClick={resetFilters} className="h-10 rounded-[10px] border-slate-200 px-4 text-[0.85rem] font-semibold shadow-sm">
                Reset Filters
              </Button>
            </div>
          </div>

          {productOptions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
              No products are available yet. Create a product first, then return here to record sales against live stock.
              <Link href="/products" className="ml-2 font-semibold text-primary hover:underline">
                Open products
              </Link>
            </div>
          ) : null}
        </div>
      </SurfacePanel>

      <div className="mt-8">
        <div className="flex items-center justify-between mb-8 px-2">
          <div>
            <h2 className="text-[1.5rem] font-bold tracking-tight text-[#0f172a]">Active Passenger Manifest</h2>
            <p className="mt-1 text-[0.95rem] font-medium text-slate-500">Boarding passes, digital credentials, and trip status for every issued ticket.</p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-blue-50/50 rounded-full border border-blue-100">
            <div className="h-2 w-2 rounded-full bg-blue-500" />
            <span className="text-[0.75rem] font-bold text-blue-600 uppercase tracking-tighter">Updated from today's stream</span>
          </div>
        </div>

        <div className="overflow-x-auto sidebar-scrollbar">
          <table className="min-w-full border-collapse">
            <thead>
              <tr className="border-b border-slate-100">
                {[
                  "Ticket ID", "Trip/Ticket", "Qty", "Total",
                  "Gate", "Boarding Status", "Date", "Actions",
                ].map((heading) => (
                  <th key={heading} className="px-6 py-5 text-left text-[0.75rem] font-bold uppercase tracking-[0.15em] text-slate-400 first:pl-2 last:pr-2">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={canViewProfit ? 10 : 9} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-12 w-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300">
                         <ShoppingCart className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-400 italic">No transactions found in this ledger view</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.id} className="group transition-all hover:bg-slate-50/50">
                    <td className="whitespace-nowrap px-6 py-6 first:pl-2">
                      <div className="flex flex-col">
                        <span className="text-[0.95rem] font-black tracking-tight text-blue-600">{row.saleNumber}</span>
                        <span className="mt-0.5 text-[0.7rem] font-bold text-slate-400 uppercase tracking-tighter">Manifest Entry</span>
                      </div>
                    </td>

                    <td className="px-6 py-6">
                      <div className="text-[0.9rem] font-bold text-slate-900 leading-tight max-w-[180px]">{row.productName}</div>
                      <div className="mt-0.5 text-[0.7rem] font-medium text-slate-400 uppercase tracking-widest">Item Record</div>
                    </td>
                    <td className="px-6 py-6 text-[0.95rem] font-bold text-slate-900">
                      {row.quantity}
                    </td>
                    <td className="whitespace-nowrap px-6 py-6 text-[0.95rem] font-black text-slate-900">
                      {formatMoney(row.total).replace(' ', '')}
                    </td>

                    <td className="whitespace-nowrap px-6 py-6 text-[0.8rem] font-bold text-slate-500 uppercase tracking-tight">
                      {row.outletName || "Not assigned"}
                    </td>
                    <td className="whitespace-nowrap px-6 py-6">
                      <span className={cn(
                        "px-4 py-1.5 rounded-full text-[0.7rem] font-black uppercase tracking-tight",
                        row.status === "standby" 
                          ? "bg-amber-50 text-amber-600 border border-amber-100" 
                          : "bg-blue-50 text-blue-600 border border-blue-100"
                      )}>
                        {row.status === "standby" ? "Not Scanned" : "Validated"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-6 font-medium text-slate-400">
                      <div className="flex flex-col">
                        <span className="text-[0.85rem] font-bold text-slate-600">{new Date(row.soldAt).toLocaleDateString('en-GB')}</span>
                        <span className="text-[0.8rem] font-black text-slate-900 uppercase">
                          {new Date(row.soldAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-6 text-right last:pr-2">
                       <ActionIconButtons
                        label={row.saleNumber}
                        onView={() => openSaleDialog("view", row)}
                        onEdit={canEdit ? () => openSaleDialog("edit", row) : undefined}
                        onDelete={canDelete ? () => setSaleToDelete(row) : undefined}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <RecordDialog
        open={saleDialogMode !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSaleDialogMode(null);
            setSaleDraft(null);
          }
        }}
        mode={saleDialogMode === "edit" ? "edit" : "view"}
        title={saleDialogMode === "edit" ? "Edit Sale" : "Sale Details"}
        description={selectedSale ? `Audit sales record ID ${selectedSale.saleNumber}.` : ""}
        fields={saleDialogMode === "edit" ? saleFields : []}
        onFieldChange={updateSaleDraft}
        onSubmit={saveSale}
      >
         {saleDialogMode === "view" && selectedSale && (
            <div className="mt-2 flex flex-col items-center">
                 <div className="w-full max-w-sm sm:max-w-md">
                    <ReceiptView sale={selectedSale} />
                 </div>
            </div>
         )}
      </RecordDialog>

      <DeleteRecordDialog
        open={saleToDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSaleToDelete(null);
          }
        }}
        title="Delete sale"
        description={saleToDelete ? `This will permanently remove ${saleToDelete.saleNumber} from the sales ledger.` : ""}
        onConfirm={deleteSale}
      />

        {activeTenant?.id === 'tacugama' ? (
          <TacugamaAddSaleDialog
            open={addOpen}
            onOpenChange={setAddOpen}
            products={productOptions}
            guests={guestOptions}
            outlets={outletOptions}
            onCreated={refreshSalesData}
          />
        ) : (
          <AddSaleDialog
            open={addOpen}
            onOpenChange={setAddOpen}
            products={productOptions}
            customers={customerOptions}
            outlets={outletOptions}
            defaultSoldBy={user?.name ?? appConfig.mockUserName}
            preselectedOutletId={user?.outletId}
            lockOutlet={user?.role !== 'super_admin' && !!user?.outletId}
            onCreated={refreshSalesData}
            apiPath={apiPath}
          />
        )}
      </div>
    </>
  );
}
