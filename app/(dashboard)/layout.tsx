import { AppShellClient } from "@/components/app-shell-client";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShellClient>{children}</AppShellClient>;
}

