"use client";

import { useEffect, useMemo, useState } from "react";
import { Building2, MapPinned, Plus, Search, Store, Boxes } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ExportMenuButton } from "@/components/export-menu-button";
import { ActionIconButtons, DeleteRecordDialog, RecordDialog, type RecordField } from "@/components/record-actions";
import { createOutlet as apiCreateOutlet, deleteOutlet as apiDeleteOutlet, fetchOutlets, type OutletRecord, updateOutlet as apiUpdateOutlet } from "@/lib/client/ticketing-api";
import { EmptySurface, InfoChip, MetricCard, MetricGrid, PageIntro } from "@/components/page-system";
import { cn } from "@/lib/utils";
import { useTenant } from "@/hooks/use-tenant";

const emptyDraft = { name: "", code: "", address: "", isActive: true };

function formatMoney(value: number) {
  return `SLE ${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function OutletsPage() {
  const { activeTenant } = useTenant();
  const [rows, setRows] = useState<OutletRecord[]>([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<OutletRecord | null>(null);
  const [draft, setDraft] = useState<(OutletRecord & typeof emptyDraft) | null>(null);
  const [mode, setMode] = useState<"view" | "edit" | "create" | null>(null);
  const [toDelete, setToDelete] = useState<OutletRecord | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await fetchOutlets(activeTenant?.id);
        if (!cancelled) setRows(data);
      } catch (error) {
        if (!cancelled) toast.error(error instanceof Error ? error.message : "Failed to load outlets.");
      }
    }
    load();
    return () => { cancelled = true; };
  }, [activeTenant?.id]);

  const filtered = useMemo(() => rows.filter((row) => [row.name, row.code, row.address].join(" ").toLowerCase().includes(search.trim().toLowerCase())), [rows, search]);
  const metrics = useMemo(() => ({
    total: filtered.length,
    active: filtered.filter((row) => row.isActive).length,
    sales: filtered.reduce((sum, row) => sum + (row.salesCount || 0), 0),
    amount: filtered.reduce((sum, row) => sum + (row.totalSalesAmount || 0), 0),
  }), [filtered]);

  const fields: RecordField[] = mode === "view" && selected ? [
    { key: "name", label: "Station/Gate Name", value: selected.name },
    { key: "address", label: "Physical Address", value: selected.address },
    { key: "isActive", label: "Online Status", value: selected.isActive ? "Active" : "Inactive" },
    { key: "salesCount", label: "Issued Tickets", value: selected.salesCount || 0 },
    { key: "totalSalesAmount", label: "Total Node Revenue", value: formatMoney(selected.totalSalesAmount || 0) },
  ] : draft ? [
    { key: "name", label: "Station/Gate Name", value: draft.name },
    { key: "address", label: "Physical Address", value: draft.address, type: "textarea" },
    { key: "isActive", label: "Online Status", value: String(draft.isActive), type: "radio", options: [{ label: "Active", value: "true" }, { label: "Inactive", value: "false" }] },
  ] : [];

  function openCreate() {
    setSelected(null);
    setDraft({ 
      id: "", 
      createdAt: new Date().toISOString(), 
      tenantId: activeTenant?.id || "",
      ...emptyDraft 
    });
    setMode("create");
  }

  function openDialog(nextMode: "view" | "edit", row: OutletRecord) {
    setSelected(row);
    setDraft(nextMode === "edit" ? { ...row, ...emptyDraft, ...row } : null);
    setMode(nextMode);
  }

  function updateDraft(key: string, value: string) {
    setDraft((current) => current ? { ...current, [key]: key === "isActive" ? value === "true" : value } : current);
  }

  async function save() {
    if (!draft) return;
    try {
      if (mode === "create") {
        const created = await apiCreateOutlet(draft);
        setRows((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name)));
        toast.success(`Added ${created.name}.`);
      } else {
        const updated = await apiUpdateOutlet(draft);
        setRows((current) => current.map((row) => row.id === updated.id ? updated : row));
        setSelected(updated);
        toast.success(`Updated ${updated.name}.`);
      }
      setMode(null);
      setDraft(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save outlet.");
    }
  }

  async function remove() {
    if (!toDelete) return;
    try {
      await apiDeleteOutlet(toDelete.id);
      setRows((current) => current.filter((row) => row.id !== toDelete.id));
      setToDelete(null);
      toast.success(`Deleted ${toDelete.name}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete outlet.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageIntro
        eyebrow={<><Store className="h-3.5 w-3.5" /> Operational Network</>}
        title="Booking Offices & Gates"
        description="Manage the physical hubs of your operation, including ticket desks, boarding gates, and regional administrative offices."
        actions={
          <>
            <ExportMenuButton
              fileName="operational-nodes"
              title="Operational Nodes"
              columns={[
                { key: "name", label: "Station/Gate" },
                { key: "code", label: "Node ID" },
                { key: "address", label: "Address" },
                { key: "salesCount", label: "Issued Tickets" }
              ]}
              rows={filtered.map((row) => ({
                name: row.name,
                code: row.code,
                address: row.address,
                salesCount: row.salesCount || 0
              }))}
            />
            <Button type="button" onClick={openCreate} className="w-full sm:w-auto">
              <Plus className="h-4 w-4" />
              Register Node
            </Button>
          </>
        }
      />

      <MetricGrid>
        <MetricCard label="Operational Nodes" value={metrics.total} icon={<Store className="h-6 w-6" strokeWidth={2.5} />} tone="blue" footer="Total configured gates/desks" />
        <MetricCard label="Online Status" value={metrics.active} icon={<Building2 className="h-6 w-6" strokeWidth={2.5} />} tone="green" footer="Nodes ready for boarding" />
        <MetricCard label="Ticket Volume" value={metrics.sales} icon={<MapPinned className="h-6 w-6" strokeWidth={2.5} />} tone="purple" footer="Tickets issued at nodes" />
        <MetricCard label="Node Revenue" value={formatMoney(metrics.amount)} icon={<Store className="h-6 w-6" strokeWidth={2.5} />} tone="amber" footer="Consolidated node sales" />
      </MetricGrid>

      <div className="flex flex-col gap-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input 
            type="text" 
            value={search} 
            onChange={(event) => setSearch(event.target.value)} 
            placeholder="Search stations, gates, or offices by name or code..." 
            className="h-11 w-full rounded-xl border border-border bg-white pl-10 pr-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/50" 
          />
        </div>
      </div>

      <div className="mt-8">
        <div className="flex items-center justify-between mb-8 px-2">
            <div>
              <h2 className="text-[1.5rem] font-bold tracking-tight text-[#0f172a]">Operational Hubs</h2>
              <p className="mt-1 text-[0.95rem] font-medium text-slate-500">Manage regional desks, boarding gates, and site-specific performance.</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-blue-50/50 rounded-full border border-blue-100">
              <div className="h-2 w-2 rounded-full bg-blue-500" />
              <span className="text-[0.75rem] font-bold text-blue-600 uppercase tracking-tighter">Verified Operational Nodes</span>
            </div>
        </div>

        <div className="overflow-x-auto sidebar-scrollbar">
          <table className="min-w-full border-collapse">
            <thead>
              <tr className="border-b border-slate-100">
                {["Station/Gate", "Location", "Operational Metrics", "Status", "Actions"].map((heading) => (
                  <th key={heading} className="px-6 py-5 text-left text-[0.75rem] font-bold uppercase tracking-[0.15em] text-slate-400 first:pl-2 last:pr-2">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-12 w-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300">
                         <Store className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-400 italic">No operational hubs found in the system registry</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.id} className="group transition-all hover:bg-slate-50/50">
                    <td className="whitespace-nowrap px-6 py-6 first:pl-2">
                      <div className="flex items-center gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-400 group-hover:bg-blue-500 group-hover:text-white transition-all duration-300 shadow-sm border border-slate-100/50">
                          <Store className="h-5 w-5" strokeWidth={2.5} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[0.95rem] font-bold text-slate-900 truncate">{row.name}</div>
                          <div className="mt-0.5 text-[0.75rem] font-medium text-slate-400 uppercase tracking-widest">Operational Node</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <div className="text-[0.9rem] font-medium text-slate-500 max-w-[200px] truncate">{row.address || "No address provided"}</div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-6">
                      <div className="flex flex-col gap-1">
                        <span className="text-[0.85rem] font-bold text-slate-900">{formatMoney(row.totalSalesAmount || 0).replace(' ', '')}</span>
                        <span className="text-[0.7rem] font-bold text-slate-400 uppercase tracking-tighter">{row.salesCount || 0} Tickets Issued</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-6">
                      <span className={cn(
                        "px-4 py-1.5 rounded-full text-[0.7rem] font-black uppercase tracking-tight border",
                        row.isActive ? "bg-blue-50 text-blue-600 border-blue-100" : "bg-slate-50 text-slate-400 border-slate-100"
                      )}>
                        {row.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-6 py-6 text-right last:pr-2">
                       <ActionIconButtons 
                          label={row.name} 
                          onView={() => openDialog("view", row)} 
                          onEdit={() => openDialog("edit", row)} 
                          onDownloadPDF={() => toast.info(`Generating PDF report for ${row.name}...`)}
                          onDelete={() => setToDelete(row)} 
                       />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <RecordDialog open={mode !== null} onOpenChange={(open) => { if (!open) { setMode(null); setDraft(null); } }} mode={mode === "view" ? "view" : mode || "view"} title={mode === "create" ? "Register Node" : mode === "edit" ? "Edit Node" : "View Node Details"} description={mode === "create" ? "Add a new boarding gate or ticket desk to the operational network." : selected ? `Audit ${selected.name} from node control.` : ""} fields={fields} onFieldChange={updateDraft} onSubmit={save} submitLabel={mode === "create" ? "Register Node" : "Save changes"} />
      <DeleteRecordDialog open={toDelete !== null} onOpenChange={(open) => { if (!open) setToDelete(null); }} title="Remove Node" description={toDelete ? `This will permanently remove ${toDelete.name} from the active network.` : ""} onConfirm={remove} />
    </div>
  );
}

