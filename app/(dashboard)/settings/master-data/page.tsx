"use client";

import { useState, useEffect } from "react";
import { Boxes, Map, CalendarClock, Settings2, Plus, Edit2, Trash2, Loader2, Save } from "lucide-react";
import { SettingsPageShell } from "@/components/settings/settings-page-shell";
import { useTenant } from "@/hooks/use-tenant";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

interface RouteData {
  id: string;
  origin: string;
  destination: string;
  duration_minutes: number;
}

export default function MasterDataPage() {
  const { activeTenant } = useTenant();
  const [activeTab, setActiveTab] = useState("routes");

  return (
    <SettingsPageShell
      eyebrow={<><Boxes className="h-3.5 w-3.5" /> Settings / Master Data</>}
      title="Master Data Management"
      description="Enterprise configuration for operational domains, topologies, and core registries."
      sectionLabel="Domain Architecture"
      sectionDescription="Maintain structural integrity across the platform's root entities."
    >
      <div className="flex flex-col md:flex-row gap-6 h-[calc(100vh-280px)] min-h-[600px] border border-slate-200 rounded-2xl bg-white overflow-hidden shadow-sm">
        {/* Sidebar Tabs */}
        <div className="w-full md:w-64 border-r border-slate-100 bg-slate-50/50 p-4 flex flex-col gap-2 shrink-0">
          <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 px-2">Data Domains</div>
          
          <button
            onClick={() => setActiveTab("routes")}
            className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-bold transition-all ${
              activeTab === "routes" 
                ? "bg-white text-blue-600 shadow-sm border border-slate-200/60 ring-1 ring-blue-500/10" 
                : "text-slate-600 hover:bg-slate-100/50 hover:text-slate-900 border border-transparent"
            }`}
          >
            <Map className="h-4 w-4" /> Transit Routes
          </button>
          
          <button
            onClick={() => setActiveTab("schedules")}
            className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-bold transition-all ${
              activeTab === "schedules" 
                ? "bg-white text-blue-600 shadow-sm border border-slate-200/60 ring-1 ring-blue-500/10" 
                : "text-slate-600 hover:bg-slate-100/50 hover:text-slate-900 border border-transparent"
            }`}
          >
            <CalendarClock className="h-4 w-4" /> Master Schedules
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 flex flex-col overflow-hidden bg-white">
          {activeTab === "routes" && <RouteManager tenantId={activeTenant?.id || "ferry"} />}
          {activeTab === "schedules" && (
            <div className="p-8 flex flex-col items-center justify-center h-full text-center">
              <div className="h-16 w-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
                <Settings2 className="h-8 w-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Schedule Manager</h3>
              <p className="text-sm text-slate-500 max-w-md mt-2">
                The global schedule matrix is currently synced via the Bootstrap initialization. Advanced CRUD operations for schedules are under active development.
              </p>
            </div>
          )}
        </div>
      </div>
    </SettingsPageShell>
  );
}

// Sub-component for Route Management
function RouteManager({ tenantId }: { tenantId: string }) {
  const [routes, setRoutes] = useState<RouteData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<RouteData | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form State
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [duration, setDuration] = useState("");

  useEffect(() => {
    fetchRoutes();
  }, [tenantId]);

  async function fetchRoutes() {
    setIsLoading(true);
    try {
      const res = await fetch("/api/routes", { headers: { "X-Tenant-Id": tenantId } });
      const data = await res.json();
      if (data.ok) setRoutes(data.routes);
    } catch (e) {
      toast.error("Failed to load routes");
    } finally {
      setIsLoading(false);
    }
  }

  function openCreate() {
    setEditingRoute(null);
    setOrigin("");
    setDestination("");
    setDuration("");
    setIsDialogOpen(true);
  }

  function openEdit(route: RouteData) {
    setEditingRoute(route);
    setOrigin(route.origin);
    setDestination(route.destination);
    setDuration(route.duration_minutes.toString());
    setIsDialogOpen(true);
  }

  async function handleSave() {
    if (!origin || !destination) {
      toast.error("Origin and Destination are required.");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        id: editingRoute?.id,
        origin,
        destination,
        duration_minutes: parseInt(duration) || 0
      };

      const method = editingRoute ? "PUT" : "POST";
      const res = await fetch("/api/routes", {
        method,
        headers: { "Content-Type": "application/json", "X-Tenant-Id": tenantId },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (data.ok) {
        toast.success(`Route successfully ${editingRoute ? "updated" : "created"}.`);
        setIsDialogOpen(false);
        fetchRoutes();
      } else {
        toast.error(data.error || "Failed to save route");
      }
    } catch (e: any) {
      toast.error(e.message || "An error occurred");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this route? This may affect existing schedules.")) return;
    
    try {
      const res = await fetch("/api/routes", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", "X-Tenant-Id": tenantId },
        body: JSON.stringify({ id })
      });
      const data = await res.json();
      if (data.ok) {
        toast.success("Route deleted successfully.");
        fetchRoutes();
      } else {
        toast.error(data.error || "Failed to delete route");
      }
    } catch (e: any) {
      toast.error(e.message || "An error occurred");
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-6 border-b border-slate-100 shrink-0">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Transit Routes</h2>
          <p className="text-sm text-slate-500 mt-1">Configure origin-destination pairs and expected durations.</p>
        </div>
        <Button onClick={openCreate} className="bg-blue-600 hover:bg-blue-700 shadow-md">
          <Plus className="h-4 w-4 mr-2" /> Add Route
        </Button>
      </div>

      <div className="flex-1 overflow-auto p-6 sidebar-scrollbar bg-slate-50/30">
        {isLoading ? (
          <div className="flex items-center justify-center h-40">
            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
          </div>
        ) : (
          <div className="border border-slate-200 rounded-2xl bg-white shadow-sm overflow-hidden">
            <Table>
              <TableHeader className="bg-slate-50/80">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="font-bold text-slate-700">Origin</TableHead>
                  <TableHead className="font-bold text-slate-700">Destination</TableHead>
                  <TableHead className="font-bold text-slate-700">Duration</TableHead>
                  <TableHead className="text-right font-bold text-slate-700">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {routes.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center h-32 text-slate-500">
                      No routes found for this tenant.
                    </TableCell>
                  </TableRow>
                ) : (
                  routes.map((route) => (
                    <TableRow key={route.id} className="group">
                      <TableCell className="font-semibold text-slate-900">{route.origin}</TableCell>
                      <TableCell className="font-semibold text-slate-900">{route.destination}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="bg-slate-100 text-slate-600 hover:bg-slate-100">
                          {route.duration_minutes} mins
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50" onClick={() => openEdit(route)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600 hover:bg-red-50" onClick={() => handleDelete(route.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editingRoute ? "Edit Route Configuration" : "Establish New Route"}</DialogTitle>
            <DialogDescription>
              Specify the origin and destination points for this transit corridor.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="origin" className="font-bold text-slate-700">Origin Point</Label>
              <Input
                id="origin"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="e.g. Aberdeen"
                className="rounded-xl border-slate-200"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="destination" className="font-bold text-slate-700">Destination Point</Label>
              <Input
                id="destination"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. Lungi"
                className="rounded-xl border-slate-200"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="duration" className="font-bold text-slate-700">Estimated Duration (Minutes)</Label>
              <Input
                id="duration"
                type="number"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="30"
                className="rounded-xl border-slate-200"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)} className="rounded-xl">Cancel</Button>
            <Button onClick={handleSave} disabled={isSaving} className="rounded-xl bg-blue-600 hover:bg-blue-700">
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
              {isSaving ? "Saving..." : "Save Route"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
