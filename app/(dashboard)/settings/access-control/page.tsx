"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronRight, Eye, EyeOff, LockKeyhole, Plus, ShieldCheck, Trash2, Store, Users, Shield } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useTenant } from "@/hooks/use-tenant";
import { 
  createRole, 
  createProfile, 
  fetchRoles, 
  deleteRole, 
  fetchOutlets, 
  createOutlet, 
  deleteOutlet,
  fetchUsers,
  deleteUser,
  type RoleRecord, 
  type OutletRecord,
  type AppUser 
} from "@/lib/client/ticketing-api";
import { ConfirmationModal } from "@/components/ui/confirmation-modal";

import { permissionRows, type PermissionRow } from "@/lib/permissions";

function PermissionBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-full bg-[#e8f0ff] px-3 py-1 text-[0.76rem] font-semibold text-[#2f5fd0]">
      {label}
    </span>
  );
}

export default function AccessControlPage() {
  const { activeTenant } = useTenant();
  const [activeTab, setActiveTab] = useState<"role" | "user" | "outlet" | "staff_list">("role");
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [outlets, setOutlets] = useState<OutletRecord[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [roleName, setRoleName] = useState("");
  const [roleDescription, setRoleDescription] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  
  const [userName, setUserName] = useState("");
  const [userUsername, setUserUsername] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [userConfirmPassword, setUserConfirmPassword] = useState("");
  const [assignedRole, setAssignedRole] = useState("");
  const [assignedOutlet, setAssignedOutlet] = useState("");

  const [outletName, setOutletName] = useState("");
  const [outletAddress, setOutletAddress] = useState("");

  const [deleteRoleData, setDeleteRoleData] = useState<{ id: string; name: string } | null>(null);
  const [deleteOutletData, setDeleteOutletData] = useState<{ id: string; name: string } | null>(null);
  const [deleteUserData, setDeleteUserData] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const totalPermissions = permissionRows.length;
  const allSelected = selectedPermissions.length === totalPermissions;

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [roleRows, outletRows, userRows] = await Promise.all([
          fetchRoles(),
          fetchOutlets(),
          fetchUsers()
        ]);
        setRoles(roleRows);
        setOutlets(outletRows);
        setUsers(userRows);
      } catch (e) {
        toast.error("Failed to load access control data.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const groupedStats = useMemo(() => {
    const uniqueModules = new Set(permissionRows.map((row) => row.module));
    return {
      moduleCount: uniqueModules.size,
      actionCount: totalPermissions,
    };
  }, [totalPermissions]);

  function togglePermission(permissionKey: string) {
    setSelectedPermissions((current) =>
      current.includes(permissionKey)
        ? current.filter((item) => item !== permissionKey)
        : [...current, permissionKey]
    );
  }

  function toggleAllPermissions() {
    setSelectedPermissions(allSelected ? [] : permissionRows.map((row) => `${row.module}:${row.action}`));
  }

  async function handleCreateRole() {
    if (!roleName.trim()) {
      toast.error("Role name is required.");
      return;
    }

    try {
      const created = await createRole({
        name: roleName,
        description: roleDescription,
        permissions: selectedPermissions
      });
      setRoles(prev => [...prev, created]);
      setRoleName("");
      setRoleDescription("");
      setSelectedPermissions([]);
      toast.success(`Role "${roleName}" saved successfully.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create role.");
    }
  }

  async function handleDeleteRole() {
    if (!deleteRoleData) return;
    setIsDeleting(true);
    try {
      await deleteRole(deleteRoleData.id);
      setRoles(prev => prev.filter(r => r.id !== deleteRoleData.id));
      toast.success(`Role "${deleteRoleData.name}" deleted.`);
    } catch (e) {
      toast.error("Could not delete role.");
    } finally {
      setDeleteRoleData(null);
      setIsDeleting(false);
    }
  }

  async function handleCreateUser() {
    if (!userName.trim() || !userUsername.trim()) {
      toast.error("User name and username are required.");
      return;
    }
    if (userPassword && userPassword !== userConfirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    if (!userPassword) {
      toast.error("Password is required.");
      return;
    }
    if (!assignedRole) {
      toast.error("Please select a role.");
      return;
    }
    
    if (activeTenant?.slug === "ferry" && assignedRole !== "super_admin" && !assignedOutlet) {
      toast.error("Staff must be assigned to an outlet.");
      return;
    }

    try {
      await createProfile({
        name: userName,
        username: userUsername,
        email: userEmail || undefined,
        password: userPassword,
        role: assignedRole as any,
        outletId: assignedRole === "super_admin" ? undefined : assignedOutlet,
        isActive: true,
        tenantId: activeTenant?.id || 'ferry',
        canApprove: ["admin", "super_admin", "Manager"].includes(assignedRole)
      });
      setUserName("");
      setUserUsername("");
      setUserEmail("");
      setUserPassword("");
      setUserConfirmPassword("");
      setAssignedRole("");
      setAssignedOutlet("");
      toast.success(`Staff account for ${userName} created!`, {
        description: userEmail ? `Credentials have been sent to ${userEmail}` : `Credentials have been generated.`,
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create staff member.");
    }
  }

  async function handleCreateOutlet() {
    if (!outletName.trim()) {
      toast.error("Outlet name is required.");
      return;
    }

    try {
      const created = await createOutlet({
        name: outletName,
        code: "", // Server will generate if empty
        address: outletAddress,
        isActive: true,
        tenantId: activeTenant?.id || 'ferry'
      });
      setOutlets(prev => [...prev, created]);
      setOutletName("");
      setOutletAddress("");
      toast.success(`Outlet "${outletName}" registered.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create outlet.");
    }
  }

  async function handleDeleteOutlet() {
    if (!deleteOutletData) return;
    setIsDeleting(true);
    try {
      await deleteOutlet(deleteOutletData.id);
      setOutlets(prev => prev.filter(o => o.id !== deleteOutletData.id));
      toast.success(`Outlet "${deleteOutletData.name}" deleted.`);
    } catch (e) {
      toast.error("Could not delete outlet.");
    } finally {
      setDeleteOutletData(null);
      setIsDeleting(false);
    }
  }

  async function handleDeleteUser() {
    if (!deleteUserData) return;
    setIsDeleting(true);
    try {
      await deleteUser(deleteUserData.id);
      setUsers(prev => prev.filter(u => u.id !== deleteUserData.id));
      toast.success(`Account for "${deleteUserData.name}" removed.`);
    } catch (e) {
      toast.error("Could not delete staff account.");
    } finally {
      setDeleteUserData(null);
      setIsDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <ConfirmationModal
        isOpen={!!deleteRoleData}
        onClose={() => setDeleteRoleData(null)}
        onConfirm={handleDeleteRole}
        isLoading={isDeleting}
        title="Permanently Delete Role?"
        description={`This will erase the role "${deleteRoleData?.name}". Users with this role may lose access to critical modules immediately.`}
      />

      <ConfirmationModal
        isOpen={!!deleteOutletData}
        onClose={() => setDeleteOutletData(null)}
        onConfirm={handleDeleteOutlet}
        isLoading={isDeleting}
        title="Delete Outlet Branch?"
        description={`Are you sure you want to delete "${deleteOutletData?.name}"? All sales data for this outlet will remain, but new staff assignments to this branch will be blocked.`}
      />

      <ConfirmationModal
        isOpen={!!deleteUserData}
        onClose={() => setDeleteUserData(null)}
        onConfirm={handleDeleteUser}
        isLoading={isDeleting}
        title="Revoke System Access?"
        description={`Are you sure you want to delete the account for "${deleteUserData?.name}"? They will be logged out immediately and their credentials will be invalidated.`}
      />
      <section className="rounded-[20px] border border-slate-200/60 bg-white p-6 shadow-sm relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.01] to-transparent opacity-50" />
        <div className="relative flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-primary text-white shadow-md shadow-primary/10">
            <LockKeyhole className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-[1.5rem] font-black tracking-tight text-slate-900">Access Control</h1>
            <p className="text-[0.9rem] font-medium text-slate-500/80">Manage operational roles, personnel accounts, and terminals</p>
          </div>
        </div>
      </section>

      <section className="rounded-[20px] border border-slate-100 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-50 bg-slate-50/30 px-6">
          <div className="flex gap-8">
            {[
              { id: "role", label: "Operational Roles", icon: Shield },
              { id: "staff_list", label: "Personnel Directory", icon: Users },
              { id: "user", label: "Provision Personnel", icon: Plus },
              ...(activeTenant?.slug === "ferry" ? [{ id: "outlet", label: "Terminal Locations", icon: Store }] : [])
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  "flex items-center gap-2 border-b-2 py-4 text-[0.88rem] font-bold transition-all",
                  activeTab === tab.id
                    ? "border-primary text-primary"
                    : "border-transparent text-slate-400 hover:text-slate-600"
                )}
              >
                <tab.icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6">
          {activeTab === "role" && (
            <div className="flex flex-col gap-8">
              <div className="grid gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
                <article className="rounded-[18px] border border-[#e3e7ef] bg-white p-5">
                  <h2 className="text-[1.05rem] font-semibold text-[#111827]">New Role Definition</h2>
                  <div className="mt-5 space-y-5">
                    <label className="flex flex-col gap-2">
                      <span className="text-[0.92rem] font-medium text-[#1f2937]">Role Name *</span>
                      <Input value={roleName} onChange={(e) => setRoleName(e.target.value)} placeholder="e.g., Booking Clerk" className="h-11 rounded-[10px]" />
                    </label>
                    <label className="flex flex-col gap-2">
                       <span className="text-[0.92rem] font-medium text-[#1f2937]">Description</span>
                       <Textarea value={roleDescription} onChange={(e) => setRoleDescription(e.target.value)} placeholder="Role description..." className="min-h-[110px] rounded-[10px]" />
                    </label>
                    <Button onClick={handleCreateRole} className="h-11 w-full bg-[#3468f2] text-white">
                      <Plus className="mr-2 h-4 w-4" /> Save Role
                    </Button>
                  </div>
                </article>

                <article className="overflow-hidden rounded-[18px] border border-[#e3e7ef] bg-white">
                  <div className="p-5 border-b border-gray-100 flex justify-between items-center">
                    <h2 className="text-[1.05rem] font-semibold text-[#111827]">Feature Access</h2>
                    <span className="text-xs font-bold text-[#3468f2] bg-[#f0f5ff] px-2 py-1 rounded-full">{selectedPermissions.length} selected</span>
                  </div>
                  <div className="max-h-[500px] overflow-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50/50">
                        <tr className="border-b border-gray-100">
                          <th className="w-12 p-4"><Checkbox checked={allSelected} onCheckedChange={toggleAllPermissions} /></th>
                          <th className="p-4 text-left text-[0.75rem] font-bold uppercase text-gray-400">Module</th>
                          <th className="p-4 text-left text-[0.75rem] font-bold uppercase text-gray-400">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {permissionRows.map((row) => (
                          <tr key={`${row.module}:${row.action}`} className="border-b border-gray-50">
                            <td className="p-4"><Checkbox checked={selectedPermissions.includes(`${row.module}:${row.action}`)} onCheckedChange={() => togglePermission(`${row.module}:${row.action}`)} /></td>
                            <td className="p-4"><PermissionBadge label={row.module} /></td>
                            <td className="p-4 text-sm font-medium text-gray-700">{row.action}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </article>
              </div>
            </div>
          )}

          {activeTab === "staff_list" && (
            <div className="flex flex-col gap-6">
              <div className="overflow-hidden rounded-[20px] border border-slate-100 bg-white shadow-sm">
                <table className="w-full">
                  <thead className="bg-slate-50/80">
                    <tr>
                      <th className="px-6 py-4 text-left text-[0.75rem] font-bold uppercase tracking-wider text-slate-400">Name & Email</th>
                      <th className="px-6 py-4 text-left text-[0.75rem] font-bold uppercase tracking-wider text-slate-400">Authority Role</th>
                      <th className="px-6 py-4 text-left text-[0.75rem] font-bold uppercase tracking-wider text-slate-400">Terminal</th>
                      <th className="px-6 py-4 text-right text-[0.75rem] font-bold uppercase tracking-wider text-slate-400">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-600 font-bold text-xs uppercase shadow-sm">{u.initials}</div>
                            <div className="flex flex-col">
                              <span className="text-sm font-bold text-slate-900 leading-none">{u.name}</span>
                              <span className="mt-1 text-xs text-slate-400 font-medium">{u.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                             {u.role.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                           <span className="text-sm font-medium text-slate-500">{u.outletName || "Global Access"}</span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {u.role !== "super_admin" && (
                             <button 
                               onClick={() => setDeleteUserData({ id: u.id, name: u.name })}
                               className="h-9 w-9 inline-flex items-center justify-center rounded-xl bg-red-50 text-red-500 hover:bg-red-100 transition-all border border-red-100"
                             >
                                <Trash2 className="h-4 w-4" />
                             </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {users.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-6 py-20 text-center text-slate-400 font-medium">No personnel accounts found in the registry.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "user" && (
            <div className="mx-auto max-w-[700px] rounded-[24px] border border-[#e3e7ef] bg-white p-8">
              <h2 className="text-[1.25rem] font-bold text-[#111827]">Personnel Access Provisioning</h2>
              <div className="mt-8 flex flex-col gap-6">
                 <div className="grid gap-6 sm:grid-cols-2">
                    <label className="flex flex-col gap-2">
                      <span className="text-[0.9rem] font-semibold text-gray-700">Official Name *</span>
                      <Input value={userName} onChange={(e) => setUserName(e.target.value)} placeholder="Personnel Full Name" className="h-12 rounded-[12px]" />
                    </label>
                    <label className="flex flex-col gap-2">
                      <span className="text-[0.9rem] font-semibold text-gray-700">Username *</span>
                      <Input value={userUsername} onChange={(e) => setUserUsername(e.target.value)} placeholder="Login Username" className="h-12 rounded-[12px]" />
                    </label>
                 </div>
                 <div className="grid gap-6 sm:grid-cols-2">
                    <label className="flex flex-col gap-2">
                      <span className="text-[0.9rem] font-semibold text-gray-700">Password *</span>
                      <Input type="password" value={userPassword} onChange={(e) => setUserPassword(e.target.value)} placeholder="••••••••" className="h-12 rounded-[12px]" />
                    </label>
                    <label className="flex flex-col gap-2">
                      <span className="text-[0.9rem] font-semibold text-gray-700">Confirm Password *</span>
                      <Input type="password" value={userConfirmPassword} onChange={(e) => setUserConfirmPassword(e.target.value)} placeholder="••••••••" className="h-12 rounded-[12px]" />
                    </label>
                 </div>
                 <div className="grid gap-6 sm:grid-cols-1">
                    <label className="flex flex-col gap-2">
                      <span className="text-[0.9rem] font-semibold text-gray-700">Official Email (Optional)</span>
                      <Input value={userEmail} onChange={(e) => setUserEmail(e.target.value)} placeholder="email@address.com" className="h-12 rounded-[12px]" />
                    </label>
                 </div>
                 <div className={cn("grid gap-6", activeTenant?.slug === "ferry" ? "sm:grid-cols-2" : "sm:grid-cols-1")}>
                    <div className="flex flex-col gap-2">
                      <span className="text-[0.9rem] font-semibold text-gray-700">Role Selection *</span>
                      <select value={assignedRole} onChange={(e) => {setAssignedRole(e.target.value); if(e.target.value === "super_admin") setAssignedOutlet("");}} className="h-12 w-full rounded-[12px] border border-[#d8e0ec] bg-white px-4">
                         <option value="" disabled>Choose role</option>
                         {roles.map(r => <option key={r.id} value={r.name}>{r.name}</option>)}
                      </select>
                    </div>
                    {activeTenant?.slug === "ferry" && (
                      <div className="flex flex-col gap-2">
                        <span className="text-[0.9rem] font-semibold text-gray-700">Terminal Assignment *</span>
                        <select disabled={assignedRole === "super_admin"} value={assignedOutlet} onChange={(e) => setAssignedOutlet(e.target.value)} className="h-12 w-full rounded-[12px] border border-[#d8e0ec] bg-white px-4 disabled:opacity-50">
                           <option value="" disabled>Select terminal</option>
                           {outlets.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                        </select>
                      </div>
                    )}
                 </div>
                 <Button onClick={handleCreateUser} className="h-[52px] bg-[#3468f2] text-white font-bold text-lg">
                    Confirm & Send Email
                 </Button>
              </div>
            </div>
          )}

          {activeTab === "outlet" && (
            <div className="mx-auto max-w-[800px]">
              <article className="rounded-[18px] border border-[#e3e7ef] bg-white p-6 mb-8">
                <h2 className="text-[1.15rem] font-bold text-[#111827]">Terminal Registration</h2>
                <div className="mt-6 grid gap-6 sm:grid-cols-2">
                   <Input value={outletName} onChange={(e) => setOutletName(e.target.value)} placeholder="Outlet Name" className="h-11" />
                   <Input value={outletAddress} onChange={(e) => setOutletAddress(e.target.value)} placeholder="Full Address" className="h-11 col-span-full" />
                   <Button onClick={handleCreateOutlet} className="h-11 bg-[#3468f2] col-span-full">Register Terminal</Button>
                </div>
              </article>
              <div className="grid gap-4 sm:grid-cols-2">
                {outlets.map((outlet) => (
                  <div key={outlet.id} className="flex items-center justify-between p-5 bg-white border border-gray-100 rounded-xl shadow-sm">
                    <div>
                      <h4 className="font-bold text-gray-900">{outlet.name}</h4>
                    </div>
                    <button 
                      onClick={() => setDeleteOutletData({ id: outlet.id, name: outlet.name })} 
                      className="text-gray-300 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

