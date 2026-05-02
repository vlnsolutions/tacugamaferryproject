import { MessageSquareText } from "lucide-react";
import { SettingsPageShell } from "@/components/settings/settings-page-shell";

export default function SmsSettingsPage() {
  return (
    <SettingsPageShell
      eyebrow={<><MessageSquareText className="h-3.5 w-3.5" /> Settings / SMS</>}
      title="SMS"
      description="Prepare outbound messaging, SMS templates, and provider controls from a dedicated settings page."
      sectionLabel="SMS Configuration"
      sectionDescription="This route is active and ready for the SMS page UI when you send it."
    />
  );
}

