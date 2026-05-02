"use client";

import { useState } from "react";
import { DatabaseZap, RefreshCw, AlertTriangle, CheckCircle2, Server, Globe, History, ShieldCheck } from "lucide-react";
import { SettingsPageShell } from "@/components/settings/settings-page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";

export default function DataSynchronizerPage() {
  const [isResetting, setIsResetting] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleReset = async () => {
    if (!confirm("CRITICAL ACTION: This will PERMANENTLY WIPE all operational data and restore seed records. Are you absolutely sure?")) {
      return;
    }

    setIsResetting(true);
    setProgress(10);

    try {
      toast.loading("Initiating Authoritative Reset...", { id: "reset-db" });

      const response = await fetch("/api/reset-db", { method: "POST" });
      setProgress(50);

      const data = await response.json();

      if (data.ok) {
        setProgress(100);
        toast.success("Database Synchronized", {
          id: "reset-db",
          description: "Terminal registries have been authoritative re-seeded."
        });
        setTimeout(() => window.location.reload(), 1500);
      } else {
        throw new Error(data.error || "Reset failed");
      }
    } catch (error: any) {
      toast.error("Synchronization Failure", {
        id: "reset-db",
        description: error.message
      });
      setProgress(0);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <SettingsPageShell
      eyebrow={<><DatabaseZap className="h-3.5 w-3.5" /> Settings / Data Synchronizer</>}
      title="Data Synchronizer"
      description="Manage the core multi-tenant registries and authoritative data synchronization."
      sectionLabel="Operational State"
      sectionDescription="Maintain absolute integrity of the transport platform's data layer."
    >
      <div className="grid gap-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-slate-50/50 border-slate-200 shadow-none">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Server className="h-3.5 w-3.5 text-blue-500" /> Primary Registry
              </CardDescription>
              <CardTitle className="text-xl">PostgreSQL</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1.5 py-0.5">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Operational
              </Badge>
            </CardContent>
          </Card>

          <Card className="bg-slate-50/50 border-slate-200 shadow-none">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Globe className="h-3.5 w-3.5 text-indigo-500" /> Multi-Tenancy
              </CardDescription>
              <CardTitle className="text-xl">Active Isolated</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 gap-1.5 py-0.5">
                <ShieldCheck className="h-3 w-3" />
                Auth Enforced
              </Badge>
            </CardContent>
          </Card>

          <Card className="bg-slate-50/50 border-slate-200 shadow-none">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <History className="h-3.5 w-3.5 text-amber-500" /> Last Sync
              </CardDescription>
              <CardTitle className="text-xl">Automatic</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-slate-500 font-medium">Synchronized via Bootstrap Phase</div>
            </CardContent>
          </Card>
        </div>

        <Card className="border-slate-200 shadow-lg shadow-slate-200/40">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  <DatabaseZap className="h-5 w-5 text-indigo-600" />
                  Registry Initialization
                </CardTitle>
                <CardDescription className="mt-1">
                  Perform a full schema migration and seed the authoritative multi-tenant registries.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-4 flex gap-4 items-start">
              <div className="bg-amber-100 p-2 rounded-full">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-amber-900">Destructive Operational Warning</h4>
                <p className="text-xs text-amber-800 leading-relaxed">
                  The 'Reset & Re-seed' action will purge all existing data in the operational tables including sales, tickets, and bookings.
                  Use this only for system restoration or during the initial terminal provisioning phase.
                </p>
              </div>
            </div>

            {isResetting && (
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                  <span>Synchronizing registries...</span>
                  <span>{progress}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-4"
                disabled={isResetting}
                onClick={() => window.location.reload()}
              >
                <RefreshCw className={`mr-2 h-3.5 w-3.5 ${isResetting ? "animate-spin" : ""}`} />
                Check Sync State
              </Button>
              <Button
                className="h-9 px-6 bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200"
                onClick={handleReset}
                disabled={isResetting}
              >
                {isResetting ? "Synchronizing..." : "Reset & Re-seed Registry"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-2">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Active Migrations
            </h3>
            <div className="space-y-2">
              {[
                { name: "Schema Phase 1: Core Tables", status: "applied" },
                { name: "Schema Phase 2: multi-tenant Fields", status: "applied" },
                { name: "Registry Phase 1: Terminal Assets", status: "applied" },
                { name: "Registry Phase 2: Operations Seed", status: "applied" },
              ].map((m, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-md border border-slate-100 bg-white/50 text-xs">
                  <span className="font-medium text-slate-700">{m.name}</span>
                  <div className="flex items-center gap-1.5 text-emerald-600 font-semibold">
                    <CheckCircle2 className="h-3 w-3" />
                    APPLIED
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <History className="h-4 w-4 text-indigo-600" />
              Recent Operations
            </h3>
            <div className="space-y-2">
              <div className="p-3 rounded-md border border-slate-100 bg-slate-50/30 text-xs flex items-center justify-center h-[162px] text-slate-400 italic">
                No recent manual synchronizations detected.
              </div>
            </div>
          </div>
        </div>
      </div>
    </SettingsPageShell>
  );
}

