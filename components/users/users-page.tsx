"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Search, ShieldCheck, UserCog, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ExportMenuButton } from "@/components/export-menu-button";
import { ActionIconButtons, DeleteRecordDialog, RecordDialog, type RecordField } from "@/components/record-actions";
import { createUser as apiCreateUser, deleteUser as apiDeleteUser, fetchOutlets, fetchUsers, type OutletRecord, type UserRecord, updateUser as apiUpdateUser } from "@/lib/client/ticketing-api";
import { EmptySurface, InfoChip, MetricCard, MetricGrid, PageIntro, SurfacePanel } from "@/components/page-system";

const emptyDraft = { email: "", name: "", role: "sales_staff" as UserRecord["role"], outletId: "", isActive: true, canApprove: false, password: "", permissions: [] as string[] };

export function UsersPage() {
  const [rows, setRows] = useState<UserRecord[]>([]);
  const [outlets, setOutlets] = useState<OutletRecord[]>([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<UserRecord | null>(null);
  const [draft, setDraft] = useState<(UserRecord & { password?: string }) | null>(null);
  const [mode, setMode] = useState<"view" | "edit" | "create" | null>(null);
  const [toDelete, setToDelete] = useState<UserRecord | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [users, outletRows] = await Promise.all([fetchUsers(), fetchOutlets()]);
        if (!cancelled) { setRows(users); setOutlets(outletRows); }
      } catch (error) {
        if (!cancelled) toast.error(error instanceof Error ? error.message : "Failed to load users.");
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => rows.filter((row) => [row.name, row.email, row.role, row.outletName || ""].join(" ").toLowerCase().includes(search.trim().toLowerCase())), [rows, search]);
  const metrics = useMemo(() => ({ total: filtered.length, admins: filtered.filter((row) => row.role !== "sales_staff").length, staff: filtered.filter((row) => row.role === "sales_staff").length, approvals: filtered.filter((row) => row.canApprove).length }), [filtered]);

  const fields: RecordField[] = mode === "view" && selected ? [
    { key: "name", label: "Name", value: selected.name },
    { key: "email", label: "Email", value: selected.email },
    { key: "role", label: "Role", value: selected.role },
    { key: "outletName", label: "Outlet", value: selected.outletName || "-" },
    { key: "isActive", label: "Status", value: selected.isActive ? "Active" : "Inactive" },
    { key: "canApprove", label: "Can Approve", value: selected.canApprove ? "Yes" : "No" },
    { key: "salesCount", label: "Sales", value: selected.salesCount || 0 },
  ] : draft ? [
    { key: "name", label: "Name", value: draft.name },
    { key: "email", label: "Email", value: draft.email },
    { key: "role", label: "Role", value: draft.role },
    { key: "outletId", label: "Outlet ID", value: draft.outletId || "" },
    { key: "isActive", label: "Active (true/false)", value: String(draft.isActive) },
    { key: "canApprove", label: "Can Approve (true/false)", value: String(draft.canApprove) },
    { key: "password", label: mode === "create" ? "Password" : "New Password", value: draft.password || "" },
  ] : [];

  function openCreate() { setSelected(null); setDraft({ id: "", initials: "", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), salesCount: 0, salesAmount: 0, ...emptyDraft }); setMode("create"); }
  function openDialog(nextMode: "view" | "edit", row: UserRecord) { setSelected(row); setDraft(nextMode === "edit" ? { ...row, password: "" } : null); setMode(nextMode); }
  function updateDraft(key: string, value: string) { setDraft((current) => current ? { ...current, [key]: key === "isActive" || key === "canApprove" ? value === "true" : value } : current); }

  async function save() {
    if (!draft) return;
    
    // Enforce strict architecture rules in UI
    const payload = {
      ...draft,
      outletId: draft.role === "super_admin" ? "" : draft.outletId
    };
    
    if (payload.role === "sales_staff" && !payload.outletId) {
      toast.error("Architecture Violation: Staff must be assigned to an outlet.");
      return;
    }

    try {
      if (mode === "create") {
        const created = await apiCreateUser(payload);
        setRows((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name)));
        toast.success(`Added ${created.name}.`);
      } else {
        const updated = await apiUpdateUser(payload);
        setRows((current) => current.map((row) => row.id === updated.id ? updated : row));
        setSelected(updated);
        toast.success(`Updated ${updated.name}.`);
      }
      setMode(null);
      setDraft(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save user.");
    }
  }

  async function remove() {
    if (!toDelete) return;
    try {
      await apiDeleteUser(toDelete.id);
      setRows((current) => current.filter((row) => row.id !== toDelete.id));
      setToDelete(null);
      toast.success(`Deleted ${toDelete.name}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete user.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageIntro eyebrow={<><UserCog className="h-3.5 w-3.5" /> Staff & access</>} title="Staff" description="Manage admins, sales staff, approvals, and outlet assignments from one workspace." actions={<><InfoChip>{filtered.length} users</InfoChip><ExportMenuButton fileName="staff-users" title="Staff" columns={[{ key: "name", label: "Name" }, { key: "email", label: "Email" }, { key: "role", label: "Role" }, { key: "outletName", label: "Outlet" }]} rows={filtered.map((row) => ({ name: row.name, email: row.email, role: row.role, outletName: row.outletName || "-" }))} /><Button type="button" onClick={openCreate} className="w-full sm:w-auto"><Plus className="h-4 w-4" />Add Staff</Button></>} />
      <MetricGrid>
        <MetricCard label="Users" value={metrics.total} icon={<Users className="h-4.5 w-4.5" />} footer="Active accounts" />
        <MetricCard label="Admins" value={metrics.admins} icon={<ShieldCheck className="h-4.5 w-4.5" />} footer="Super admin and admin users" />
        <MetricCard label="Sales Staff" value={metrics.staff} icon={<UserCog className="h-4.5 w-4.5" />} footer="POS and sales operators" />
        <MetricCard label="Approvers" value={metrics.approvals} icon={<ShieldCheck className="h-4.5 w-4.5" />} footer="Can approve transactions" />
      </MetricGrid>
      <SurfacePanel><div className="relative"><Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input type="text" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search users by name, email, role, or outlet..." className="h-11 w-full rounded-lg border border-input bg-background pl-10 pr-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-ring/50" /></div><p className="mt-3 text-xs text-muted-foreground">Available outlets: {outlets.map((outlet) => `${outlet.name} (${outlet.id})`).join(", ")}</p></SurfacePanel>
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3 md:grid-cols-2">
        {filtered.map((row) => <article key={row.id} className="rounded-xl border border-border bg-card p-5 shadow-none transition-colors hover:border-border/80"><div className="flex items-start justify-between gap-4"><div className="flex items-start gap-4"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Users className="h-4 w-4" /></div><div><h2 className="text-base font-semibold text-foreground">{row.name}</h2><p className="mt-1.5 text-sm text-muted-foreground">{row.email}</p><div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold"><span className="rounded-full bg-primary/10 px-2.5 py-1 text-primary">{row.role}</span><span className="rounded-full bg-muted px-2.5 py-1 text-foreground">{row.outletName || "No outlet"}</span></div></div></div><ActionIconButtons label={row.name} onView={() => openDialog("view", row)} onEdit={() => openDialog("edit", row)} onDelete={() => setToDelete(row)} /></div></article>)}
        {filtered.length === 0 ? <div className="col-span-full"><EmptySurface icon={<Users className="h-5 w-5" />} title="No staff found" description="Create staff accounts to manage roles and sales visibility." /></div> : null}
      </section>
      <RecordDialog open={mode !== null} onOpenChange={(open) => { if (!open) { setMode(null); setDraft(null); } }} mode={mode === "view" ? "view" : mode || "view"} title={mode === "create" ? "Add staff" : mode === "edit" ? "Edit staff" : "View staff"} description={mode === "create" ? "Create a user and assign role and outlet access." : selected ? `Manage ${selected.name} from staff control.` : ""} fields={fields} onFieldChange={updateDraft} onSubmit={save} submitLabel={mode === "create" ? "Create staff" : "Save changes"} />
      <DeleteRecordDialog open={toDelete !== null} onOpenChange={(open) => { if (!open) setToDelete(null); }} title="Delete staff" description={toDelete ? `This will remove ${toDelete.name} from staff management.` : ""} onConfirm={remove} />
    </div>
  );
}

