"use client";

import { useEffect, useMemo, useState } from "react";
import { CreditCard, Plus, Search, ShoppingBag, UserRound, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ExportMenuButton } from "@/components/export-menu-button";
import { ActionIconButtons, DeleteRecordDialog, RecordDialog, type RecordField } from "@/components/record-actions";
import {
  createCustomer as apiCreateCustomer,
  deleteCustomer as apiDeleteCustomer,
  fetchCustomers,
  type CustomerRecord,
  updateCustomer as apiUpdateCustomer,
} from "@/lib/client/ticketing-api";
import { MetricCard, MetricGrid, PageIntro } from "@/components/page-system";
import { cn } from "@/lib/utils";
import { useTenant } from "@/hooks/use-tenant";

function formatMoney(value: number) {
  return `SLE ${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

const emptyDraft = {
  name: "",
  phone: "",
  email: "",
  address: "",
};

export function CustomersPage() {
  const { activeTenant } = useTenant();
  const [customerRows, setCustomerRows] = useState<CustomerRecord[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);
  const [customerDraft, setCustomerDraft] = useState<(CustomerRecord & typeof emptyDraft) | null>(null);
  const [dialogMode, setDialogMode] = useState<"view" | "edit" | "create" | null>(null);
  const [customerToDelete, setCustomerToDelete] = useState<CustomerRecord | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadCustomers() {
      try {
        const data = await fetchCustomers(activeTenant?.id);
        if (!cancelled) {
          setCustomerRows(data);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Failed to load customers.");
        }
      }
    }

    loadCustomers();

    return () => {
      cancelled = true;
    };
  }, [activeTenant?.id]);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return customerRows.filter((customer) => {
      if (!query) {
        return true;
      }

      return [customer.name, customer.phone, customer.email, customer.address]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [customerRows, search]);

  const metrics = useMemo(() => {
    const totalOrders = filteredCustomers.reduce((sum, customer) => sum + (customer.totalOrders || 0), 0);
    const totalSpent = filteredCustomers.reduce((sum, customer) => sum + (customer.totalSpent || 0), 0);

    return {
      customers: filteredCustomers.length,
      buyingCustomers: filteredCustomers.filter((customer) => (customer.totalOrders || 0) > 0).length,
      totalOrders,
      totalSpent,
    };
  }, [filteredCustomers]);

  const exportColumns = [
    { key: "name", label: "Customer" },
    { key: "phone", label: "Phone" },
    { key: "email", label: "Email" },
    { key: "address", label: "Address" },
    { key: "totalOrders", label: "Orders" },
    { key: "totalSpent", label: "Spent" },
  ];

  const exportRows = filteredCustomers.map((customer) => ({
    name: customer.name,
    phone: customer.phone,
    email: customer.email,
    address: customer.address,
    totalOrders: customer.totalOrders || 0,
    totalSpent: formatMoney(customer.totalSpent || 0),
  }));

  const dialogFields: RecordField[] = dialogMode === "view" && selectedCustomer
    ? [
        { key: "name", label: "Passenger Name", value: selectedCustomer.name },
        { key: "phone", label: "Phone", value: selectedCustomer.phone || "-" },
        { key: "email", label: "Email", value: selectedCustomer.email || "-" },
        { key: "address", label: "Primary Residence", value: selectedCustomer.address || "-" },
        { key: "totalOrders", label: "Travel Count", value: selectedCustomer.totalOrders || 0 },
        { key: "totalSpent", label: "Total Contribution", value: formatMoney(selectedCustomer.totalSpent || 0) },
      ]
    : customerDraft
      ? [
          { key: "name", label: "Passenger Name", value: customerDraft.name },
          { key: "phone", label: "Phone", value: customerDraft.phone },
          { key: "email", label: "Email", value: customerDraft.email },
          { key: "address", label: "Primary Residence", value: customerDraft.address, type: "textarea" },
        ]
      : [];

  function openDialog(mode: "view" | "edit", customer: CustomerRecord) {
    setSelectedCustomer(customer);
    setCustomerDraft(mode === "edit" ? { ...customer, ...emptyDraft, ...customer } : null);
    setDialogMode(mode);
  }

  function openCreateDialog() {
    setSelectedCustomer(null);
    setCustomerDraft({ 
      id: "", 
      createdAt: new Date().toISOString(), 
      tenantId: activeTenant?.id || "",
      ...emptyDraft 
    });
    setDialogMode("create");
  }

  function handleUpdateDraft(key: string, value: string) {
    setCustomerDraft((current) => (current ? { ...current, [key]: value } : current));
  }

  async function saveCustomer() {
    if (!customerDraft) {
      return;
    }

    try {
      if (dialogMode === "create") {
        const created = await apiCreateCustomer(customerDraft);
        setCustomerRows((current) => [...current, created].sort((left, right) => left.name.localeCompare(right.name)));
        setSelectedCustomer(created);
        toast.success(`Added ${created.name}.`);
      } else {
        const updated = await apiUpdateCustomer(customerDraft);
        setCustomerRows((current) => current.map((customer) => (customer.id === updated.id ? updated : customer)));
        setSelectedCustomer(updated);
        toast.success(`Updated ${updated.name}.`);
      }

      setDialogMode(null);
      setCustomerDraft(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save customer.");
    }
  }

  async function deleteCustomer() {
    if (!customerToDelete) {
      return;
    }

    try {
      await apiDeleteCustomer(customerToDelete.id);
      setCustomerRows((current) => current.filter((customer) => customer.id !== customerToDelete.id));
      setCustomerToDelete(null);
      toast.success(`Deleted ${customerToDelete.name}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete customer.");
    }
  }

  function getInitials(name: string) {
    return name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("");
  }

  return (
    <div className="flex flex-col gap-6">
      <PageIntro
        eyebrow={<><Users className="h-3.5 w-3.5" /> Manifest Registry</>}
        title="Passengers & Visitors"
        description="Manage the official passenger manifest, track visitor frequency, and maintain a secure travel registry for all business units."
        actions={
          <>
            <ExportMenuButton fileName="manifest" title="Manifest" columns={exportColumns} rows={exportRows} />
            <Button type="button" onClick={openCreateDialog} className="w-full sm:w-auto">
              <Plus className="h-4 w-4" />
              Register Passenger
            </Button>
          </>
        }
      />

      <MetricGrid>
        <MetricCard label="Passenger Registry" value={metrics.customers} icon={<Users className="h-6 w-6" strokeWidth={2.5} />} tone="blue" footer="Total registered individuals" />
        <MetricCard label="Active Boardings" value={metrics.buyingCustomers} icon={<ShoppingBag className="h-6 w-6" strokeWidth={2.5} />} tone="green" footer="Individuals with travel history" />
        <MetricCard label="Travel Volume" value={metrics.totalOrders} icon={<CreditCard className="h-6 w-6" strokeWidth={2.5} />} tone="purple" footer="Total tickets issued" />
        <MetricCard label="Manifest Revenue" value={formatMoney(metrics.totalSpent)} icon={<UserRound className="h-6 w-6" strokeWidth={2.5} />} tone="amber" footer="Consolidated ticket value" />
      </MetricGrid>

      <div className="flex flex-col gap-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input 
            type="text" 
            value={search} 
            onChange={(event) => setSearch(event.target.value)} 
            placeholder="Search manifest by name, phone, email, or residence..." 
            className="h-11 w-full rounded-xl border border-border bg-white pl-10 pr-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/50" 
          />
        </div>
      </div>

      <div className="mt-8">
        <div className="flex items-center justify-between mb-8 px-2">
            <div>
              <h2 className="text-[1.5rem] font-bold tracking-tight text-[#0f172a]">Passenger Manifest</h2>
              <p className="mt-1 text-[0.95rem] font-medium text-slate-500">Track repeating visitors, travel frequency, and boarding analytics.</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-blue-50/50 rounded-full border border-blue-100">
              <div className="h-2 w-2 rounded-full bg-blue-500" />
              <span className="text-[0.75rem] font-bold text-blue-600 uppercase tracking-tighter">Verified Passenger Registry</span>
            </div>
        </div>

        <div className="overflow-x-auto sidebar-scrollbar">
          <table className="min-w-full border-collapse">
            <thead>
              <tr className="border-b border-slate-100">
                {["Passenger", "Communication", "Residence", "Travel Metrics", "Actions"].map((heading) => (
                  <th key={heading} className="px-6 py-5 text-left text-[0.75rem] font-bold uppercase tracking-[0.15em] text-slate-400 first:pl-2 last:pr-2">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-12 w-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300">
                         <Users className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-400 italic">No passengers found in the travel manifest</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr key={customer.id} className="group transition-all hover:bg-slate-50/50">
                    <td className="whitespace-nowrap px-6 py-6 first:pl-2">
                      <div className="flex items-center gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-50 text-[0.75rem] font-black text-slate-500 border border-slate-100 shadow-sm group-hover:bg-blue-600 group-hover:text-white transition-all duration-300">
                          {getInitials(customer.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[0.95rem] font-bold text-slate-900 truncate">{customer.name}</div>
                          <div className="mt-0.5 text-[0.75rem] font-medium text-slate-400 uppercase tracking-widest leading-none">Registered Passenger</div>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-6">
                      <div className="flex flex-col gap-1">
                        <span className="text-[0.8rem] font-bold text-slate-900">{customer.phone || "No Phone"}</span>
                        <span className="text-[0.7rem] font-medium text-slate-400 lowercase italic">{customer.email || "No Email"}</span>
                     </div>
                    </td>
                    <td className="px-6 py-6 font-medium text-[0.85rem] text-slate-500 max-w-[200px] truncate">
                      {customer.address || "No address recorded"}
                    </td>
                    <td className="whitespace-nowrap px-6 py-6">
                      <div className="flex flex-col gap-1">
                        <span className="text-[0.85rem] font-black text-slate-900">{formatMoney(customer.totalSpent || 0).replace(' ', '')}</span>
                        <span className="text-[0.7rem] font-bold text-slate-400 uppercase tracking-tighter">{customer.totalOrders || 0} Total Boardings</span>
                      </div>
                    </td>
                    <td className="px-6 py-6 text-right last:pr-2">
                       <ActionIconButtons
                        label={customer.name}
                        onView={() => openDialog("view", customer)}
                        onEdit={() => openDialog("edit", customer)}
                        onDownloadPDF={() => toast.info(`Generating PDF report for ${customer.name}...`)}
                        onDelete={() => setCustomerToDelete(customer)}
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
        open={dialogMode !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDialogMode(null);
            setCustomerDraft(null);
          }
        }}
        mode={dialogMode === "view" ? "view" : dialogMode || "view"}
        title={dialogMode === "create" ? "Register passenger" : dialogMode === "edit" ? "Edit passenger" : "View passenger details"}
        description={dialogMode === "create" ? "Add a new passenger to the official travel registry." : selectedCustomer ? `Manage boarding credentials for ${selectedCustomer.name}.` : ""}
        fields={dialogFields}
        onFieldChange={handleUpdateDraft}
        onSubmit={saveCustomer}
        submitLabel={dialogMode === "create" ? "Register passenger" : "Save changes"}
      />

      <DeleteRecordDialog
        open={customerToDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCustomerToDelete(null);
          }
        }}
        title="Delete passenger"
        description={customerToDelete ? `This will remove ${customerToDelete.name} from the active manifest registry.` : ""}
        onConfirm={deleteCustomer}
      />
    </div>
  );
}

