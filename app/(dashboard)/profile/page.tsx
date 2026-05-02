"use client";

import { useAuth } from "@/components/auth-provider";
import { PageIntro, SurfacePanel, SurfaceHeader, InfoChip } from "@/components/page-system";
import { Button } from "@/components/ui/button";
import { User, Mail, ShieldCheck, Store, Calendar, Save, Trash2 } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [user]);

  async function handleUpdate() {
    if (!name.trim() || !email.trim()) {
      toast.error("Name and email are required.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });

      if (!response.ok) throw new Error("Failed to update profile");
      
      toast.success("Profile updated successfully! Refreshing session...");
      // In a real app we'd re-hydrate the session, for now we let the user know
      window.location.reload(); 
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Update failed");
    } finally {
      setIsSaving(false);
    }
  }

  const roleColor = user?.role === "super_admin" ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700";

  return (
    <div className="flex flex-col gap-6">
      <PageIntro
        eyebrow={<><User className="h-3 w-3" /> User Settings</>}
        title="My Profile"
        description="Manage your personal information, security preferences, and account settings."
        actions={
          <Button variant="destructive" size="sm" onClick={logout} className="rounded-xl h-9">
            <Trash2 className="h-4 w-4" />
            Sign Out
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
        <SurfacePanel className="p-6 lg:p-8">
          <SurfaceHeader
            title="Account Information"
            description="Update your display name and contact email address."
          />
          
          <div className="mt-8 space-y-6 max-w-2xl">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-[0.72rem] font-bold uppercase tracking-wider text-muted-foreground ml-1">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-11 w-full rounded-xl border border-input bg-background pl-10 pr-4 text-sm focus:border-primary/50 outline-none transition-all"
                    placeholder="Enter full name"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[0.72rem] font-bold uppercase tracking-wider text-muted-foreground ml-1">System Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-11 w-full rounded-xl border border-input bg-background pl-10 pr-4 text-sm focus:border-primary/50 outline-none transition-all"
                    placeholder="Enter email address"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Button onClick={handleUpdate} disabled={isSaving} className="rounded-xl h-11 px-8 gap-2 font-bold shadow-md shadow-primary/20">
                <Save className="h-4 w-4" />
                {isSaving ? "Saving..." : "Update Profile"}
              </Button>
            </div>
          </div>
        </SurfacePanel>

        <div className="flex flex-col gap-6">
          <Card className="rounded-[28px] border border-[#e6e9f0] bg-white p-6 shadow-none">
            <h3 className="text-[1.1rem] font-bold text-[#111827] mb-6">User Identity</h3>
            <div className="flex flex-col items-center gap-4 pb-4">
              <div className="h-24 w-24 rounded-[32px] bg-primary flex items-center justify-center text-white shadow-xl shadow-primary/20">
                <span className="text-3xl font-black">{user?.initials || "??"}</span>
              </div>
              <div className="text-center">
                <h4 className="text-[1.2rem] font-bold text-[#111827]">{user?.name}</h4>
                <div className={cn("mt-2 inline-flex items-center rounded-full px-3 py-1 text-[0.75rem] font-bold uppercase tracking-wider", roleColor)}>
                  <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                  {user?.role?.replace('_', ' ')}
                </div>
              </div>
            </div>
            
            <div className="mt-4 space-y-3 pt-6 border-t border-gray-50">
                <div className="flex items-center gap-3 py-2">
                    <Store className="h-4 w-4 text-gray-400" />
                    <div className="flex-1">
                        <p className="text-[0.7rem] uppercase font-bold text-gray-400 tracking-wide">Assigned Outlet</p>
                        <p className="text-sm font-semibold text-gray-700">{user?.outletName || "Global Access"}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3 py-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <div className="flex-1">
                        <p className="text-[0.7rem] uppercase font-bold text-gray-400 tracking-wide">System ID</p>
                        <p className="text-sm font-semibold text-gray-700">{user?.id?.slice(0, 12)}...</p>
                    </div>
                </div>
            </div>
          </Card>

          <Card className="rounded-[28px] border border-dashed border-[#e6e9f0] bg-gray-50/50 p-6 shadow-none">
            <h3 className="text-[1.1rem] font-bold text-[#111827] mb-2 leading-tight">Security</h3>
            <p className="text-[0.82rem] text-[#6b7280] mb-6 whitespace-pre-wrap">Manage your password and dual-factor authentication.</p>
            <Button variant="outline" className="w-full h-11 rounded-2xl border-gray-200 text-[#111827] font-semibold text-sm hover:bg-white bg-transparent" disabled>
                Change Password
            </Button>
            <p className="mt-3 text-[10px] text-center text-gray-400">Request password reset from system administrator if locked.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Card({ children, className, ...props }: any) {
    return (
        <div className={cn("rounded-xl border border-border bg-card shadow-sm", className)} {...props}>
            {children}
        </div>
    );
}

