import { Bell } from "lucide-react";
import { SettingsPageShell } from "@/components/settings/settings-page-shell";

export default function NotificationSettingsPage() {
  return (
    <SettingsPageShell
      eyebrow={<><Bell className="h-3.5 w-3.5" /> Settings / Notifications</>}
      title="Notifications"
      description="Configure alert channels, delivery behavior, and notification rules from a single module."
      sectionLabel="Notification Settings"
      sectionDescription="The page scaffold is ready for the notification UI you send next."
    />
  );
}

