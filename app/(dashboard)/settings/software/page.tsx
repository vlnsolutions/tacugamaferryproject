"use client";

import { useEffect, useState } from "react";
import { Save, Settings2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { fetchSoftwareSettings, saveSoftwareSettings } from "@/lib/client/ticketing-api";

function SectionDivider() {
  return <div className="border-t border-[#e7ebf2]" />;
}

function ToggleRow({
  title,
  description,
  checked,
  onCheckedChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[14px] bg-[#f7f9fc] px-4 py-4">
      <div>
        <p className="text-[0.98rem] font-medium text-[#111827]">{title}</p>
        <p className="mt-1 text-[0.84rem] text-[#70809a]">{description}</p>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        className="h-7 w-11 border-none bg-[#d4dbe7] data-[state=checked]:bg-[#3f65f6]"
      />
    </div>
  );
}

function FieldBlock({
  label,
  value,
  onChange,
  hint,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  type?: string;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-[0.92rem] font-medium text-[#1f2937]">{label}</span>
      <Input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 rounded-[10px] border-[#d8e0ec] bg-white px-4 text-[0.95rem] text-[#111827] shadow-none focus-visible:ring-[#c9d7ff]"
      />
      {hint ? <span className="text-[0.8rem] text-[#7f8ca2]">{hint}</span> : null}
    </label>
  );
}

export default function SoftwareSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [applicationName, setApplicationName] = useState("JSMS");
  const [applicationVersion, setApplicationVersion] = useState("1.0.0");
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [debugMode, setDebugMode] = useState(false);
  const [maxLoginAttempts, setMaxLoginAttempts] = useState("5");
  const [sessionTimeout, setSessionTimeout] = useState("30");
  const [apiRateLimit, setApiRateLimit] = useState("1000");

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      setLoading(true);
      const settings = await fetchSoftwareSettings();
      if (settings) {
        setApplicationName(settings.applicationName || "JSMS");
        setApplicationVersion(settings.applicationVersion || "1.0.0");
        setMaintenanceMode(settings.maintenanceMode ?? false);
        setDebugMode(settings.debugMode ?? false);
        setMaxLoginAttempts(String(settings.maxLoginAttempts ?? "5"));
        setSessionTimeout(String(settings.sessionTimeout ?? "30"));
        setApiRateLimit(String(settings.apiRateLimit ?? "1000"));
      }
    } catch (error) {
      toast.error("Failed to load software settings");
    } finally {
      setLoading(false);
    }
  }

  function handleCancel() {
    loadSettings();
    toast.success("Settings changes discarded.");
  }

  async function handleSave() {
    try {
      setSaving(true);
      await saveSoftwareSettings({
        applicationName,
        applicationVersion,
        maintenanceMode,
        debugMode,
        maxLoginAttempts,
        sessionTimeout,
        apiRateLimit
      });
      toast.success("Software settings saved to database.");
    } catch (error) {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
     return (
       <div className="flex h-[400px] items-center justify-center">
         <Loader2 className="h-8 w-8 animate-spin text-[#3f65f6]" />
       </div>
     );
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-[22px] border border-[#dde5f1] bg-[linear-gradient(180deg,#ffffff_0%,#f9fbff_100%)] px-7 py-6 shadow-[0_10px_28px_rgba(15,23,42,0.035)]">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-[#edf3ff] text-[#316df1]">
            <Settings2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-[2rem] font-semibold tracking-[-0.05em] text-[#111827]">Software Settings</h1>
            <p className="mt-1 text-[0.96rem] text-[#66778f]">Configure application behavior and performance</p>
          </div>
        </div>
      </section>

      <section className="rounded-[22px] border border-[#dde5f1] bg-white px-7 py-7 shadow-[0_8px_24px_rgba(17,24,39,0.035)]">
        <div className="space-y-7">
          <div>
            <h2 className="text-[1.05rem] font-semibold text-[#111827]">Application Information</h2>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <FieldBlock label="Application Name" value={applicationName} onChange={setApplicationName} />
              <FieldBlock label="Application Version" value={applicationVersion} onChange={setApplicationVersion} />
            </div>
          </div>

          <SectionDivider />

          <div>
            <h2 className="text-[1.05rem] font-semibold text-[#111827]">System Behavior</h2>
            <div className="mt-5 space-y-4">
              <ToggleRow
                title="Maintenance Mode"
                description="Disable access for all users except admins"
                checked={maintenanceMode}
                onCheckedChange={setMaintenanceMode}
              />
              <ToggleRow
                title="Debug Mode"
                description="Enable detailed logging and error reporting"
                checked={debugMode}
                onCheckedChange={setDebugMode}
              />
            </div>
          </div>

          <SectionDivider />

          <div>
            <h2 className="text-[1.05rem] font-semibold text-[#111827]">Security Settings</h2>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <FieldBlock
                label="Max Login Attempts"
                value={maxLoginAttempts}
                onChange={setMaxLoginAttempts}
                hint="Before account lockout"
                type="number"
              />
              <FieldBlock
                label="Session Timeout (minutes)"
                value={sessionTimeout}
                onChange={setSessionTimeout}
                hint="Inactivity timeout"
                type="number"
              />
            </div>
          </div>

          <SectionDivider />

          <div>
            <h2 className="text-[1.05rem] font-semibold text-[#111827]">Performance</h2>
            <div className="mt-5 grid gap-5">
              <FieldBlock
                label="API Rate Limit (requests/hour)"
                value={apiRateLimit}
                onChange={setApiRateLimit}
                hint="Maximum API requests per hour per user"
                type="number"
              />
            </div>
          </div>

          <SectionDivider />

          <div className="flex items-center justify-end gap-3">
            <Button type="button" variant="outline" size="lg" onClick={handleCancel} className="px-6">
              Cancel
            </Button>
            <Button
              type="button"
              size="lg"
              onClick={handleSave}
              disabled={saving}
              className="bg-[linear-gradient(180deg,#2f6fed_0%,#2559c5_100%)] px-6 text-white shadow-[0_10px_20px_rgba(47,111,237,0.18)] hover:opacity-95"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

