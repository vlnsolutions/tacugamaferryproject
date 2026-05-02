"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, Pencil, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { fetchRoles, deleteRole, updateRole, type RoleRecord } from "@/lib/client/ticketing-api";
import { ConfirmationModal } from "@/components/ui/confirmation-modal";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { permissionRows } from "@/lib/permissions";

function PermissionBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-full bg-[#e8f0ff] px-3 py-1 text-[0.76rem] font-semibold text-[#3468f2]">
      {label}
    </span>
  );
}

export default function RolePermissionPage() {
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteData, setDeleteData] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [editRole, setEditRole] = useState<RoleRecord | null>(null);
  const [editRoleName, setEditRoleName] = useState("");
  const [editRoleDescription, setEditRoleDescription] = useState("");
  const [editSelectedPermissions, setEditSelectedPermissions] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const totalPermissions = permissionRows.length;
  const allSelected = editSelectedPermissions.length === totalPermissions;

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await fetchRoles();
        if (!cancelled) {
          setRoles(data);
          setLoading(false);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error("Failed to load roles from database.");
          setLoading(false);
        }
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  async function handleDelete() {
    if (!deleteData) return;
    setIsDeleting(true);
    try {
      await deleteRole(deleteData.id);
      setRoles((prev) => prev.filter((r) => r.id !== deleteData.id));
      toast.success(`Role "${deleteData.name}" deleted.`);
    } catch (error) {
      toast.error("Failed to delete role.");
    } finally {
      setDeleteData(null);
      setIsDeleting(false);
    }
  }

  function togglePermission(permissionKey: string) {
    setEditSelectedPermissions((current) =>
      current.includes(permissionKey)
        ? current.filter((item) => item !== permissionKey)
        : [...current, permissionKey]
    );
  }

  function toggleAllPermissions() {
    setEditSelectedPermissions(allSelected ? [] : permissionRows.map((row) => `${row.module}:${row.action}`));
  }

  async function handleSaveEdit() {
    if (!editRole) return;
    if (!editRoleName.trim()) {
      toast.error("Role name is required.");
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updateRole({
        id: editRole.id,
        name: editRoleName,
        description: editRoleDescription,
        permissions: editSelectedPermissions,
      });

      setRoles((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      toast.success(`Role "${updated.name}" updated successfully.`);
      setEditRole(null);
    } catch (error) {
      toast.error("Failed to update role.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <ConfirmationModal
        isOpen={!!deleteData}
        onClose={() => setDeleteData(null)}
        onConfirm={handleDelete}
        isLoading={isDeleting}
        title="Delete Role?"
        description={`This will permanently delete the role "${deleteData?.name}". Any users assigned to this role may lose access to certain modules.`}
      />
      <section className="rounded-[22px] border border-[#dde5f1] bg-[linear-gradient(180deg,#ffffff_0%,#f9fbff_100%)] px-7 py-6 shadow-[0_10px_28px_rgba(15,23,42,0.035)]">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-[#edf3ff] text-[#316df1]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-[2rem] font-semibold tracking-[-0.05em] text-[#111827]">Role Authority Center</h1>
            <p className="mt-1 text-[0.96rem] text-[#66778f]">Define and configure operational authority levels</p>
          </div>
        </div>
      </section>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {loading ? (
             <div className="col-span-full flex h-40 items-center justify-center rounded-2xl border border-dashed text-muted-foreground">
                 <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Fetching roles...
             </div>
        ) : roles.length === 0 ? (
            <div className="col-span-full flex h-40 items-center justify-center rounded-2xl border border-dashed text-muted-foreground">
                No roles found in the database.
            </div>
        ) : roles.map((role) => (
          <article
            key={role.id}
            className="flex flex-col rounded-[18px] border border-[#dde5f1] bg-white p-6 shadow-[0_4px_16px_rgba(17,24,39,0.04)] transition-shadow hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[1.1rem] font-semibold text-[#111827]">{role.name}</h2>
                <p className="mt-1 text-[0.88rem] text-[#66778f] line-clamp-2">{role.description || "No description provided."}</p>
                <p className="mt-2 text-[0.7rem] font-bold uppercase tracking-wider text-[#9aa4b6]">
                    Created {new Date(role.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditRole(role);
                    setEditRoleName(role.name);
                    setEditRoleDescription(role.description || "");
                    setEditSelectedPermissions(role.permissions);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e3e7ef] text-[#4b7cf3] transition-colors hover:bg-[#edf3ff]"
                  aria-label={`Edit ${role.name}`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteData({ id: role.id, name: role.name })}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#fee2e2] text-[#ef4444] transition-colors hover:bg-[#fef2f2]"
                  aria-label={`Delete ${role.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-5">
              <p className="mb-3 text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-[#7f8ca2]">
                Permissions ({role.permissions.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {role.permissions.slice(0, 10).map((perm) => (
                  <span
                    key={perm}
                    className="inline-flex items-center rounded-full border border-[#dbeafe] bg-[#eff6ff] px-2.5 py-1 text-[0.74rem] font-medium text-[#3468f2]"
                  >
                    {perm}
                  </span>
                ))}
                {role.permissions.length > 10 && (
                    <span className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-[0.74rem] font-medium text-gray-500">
                        +{role.permissions.length - 10} more
                    </span>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      <Dialog open={!!editRole} onOpenChange={(open) => !open && setEditRole(null)}>
        <DialogContent className="sm:max-w-[750px] max-h-[90vh] flex flex-col p-0 overflow-hidden gap-0 bg-[#f9fafb]">
          <DialogHeader className="px-6 py-5 border-b bg-white border-slate-100 shrink-0">
            <DialogTitle className="text-lg font-bold text-slate-900">Edit Role Permissions</DialogTitle>
            <DialogDescription className="text-sm text-slate-500">
              Modify the permissions assigned to the <strong>{editRole?.name}</strong> role.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-2">
                <span className="text-sm font-semibold text-slate-700">Role Name *</span>
                <Input value={editRoleName} onChange={(e) => setEditRoleName(e.target.value)} placeholder="e.g., Booking Agent" className="h-10 bg-white" />
              </label>
              <label className="flex flex-col gap-2">
                <span className="text-sm font-semibold text-slate-700">Description</span>
                <Input value={editRoleDescription} onChange={(e) => setEditRoleDescription(e.target.value)} placeholder="Role description..." className="h-10 bg-white" />
              </label>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm flex-1 flex flex-col">
              <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <h2 className="text-[0.95rem] font-bold text-slate-800">Operational Authority Matrix</h2>
                <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-100/50">
                  {editSelectedPermissions.length} selected
                </span>
              </div>
              <div className="flex-1 overflow-auto sidebar-scrollbar">
                <table className="w-full text-sm text-left">
                  <thead className="bg-white sticky top-0 z-10 shadow-[0_1px_0_#f1f5f9]">
                    <tr>
                      <th className="w-12 px-4 py-3 border-b border-slate-100"><Checkbox checked={allSelected} onCheckedChange={toggleAllPermissions} /></th>
                      <th className="px-4 py-3 font-bold text-slate-500 uppercase tracking-wider text-[11px] border-b border-slate-100">Module</th>
                      <th className="px-4 py-3 font-bold text-slate-500 uppercase tracking-wider text-[11px] border-b border-slate-100">Action</th>
                      <th className="px-4 py-3 font-bold text-slate-500 uppercase tracking-wider text-[11px] border-b border-slate-100 hidden sm:table-cell">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {permissionRows.map((row) => (
                      <tr key={`${row.module}:${row.action}`} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3">
                          <Checkbox 
                            checked={editSelectedPermissions.includes(`${row.module}:${row.action}`)} 
                            onCheckedChange={() => togglePermission(`${row.module}:${row.action}`)} 
                          />
                        </td>
                        <td className="px-4 py-3"><PermissionBadge label={row.module} /></td>
                        <td className="px-4 py-3 font-medium text-slate-700">{row.action}</td>
                        <td className="px-4 py-3 text-slate-500 text-xs hidden sm:table-cell">{row.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <DialogFooter className="px-6 py-4 border-t border-slate-100 bg-white shrink-0">
            <Button type="button" variant="outline" onClick={() => setEditRole(null)} disabled={isSaving}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={isSaving} className="bg-blue-600 text-white hover:bg-blue-700">
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

