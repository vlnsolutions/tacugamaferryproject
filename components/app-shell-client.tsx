"use client";

import dynamic from "next/dynamic";

const AppShellDynamic = dynamic(
  () => import("@/components/app-shell").then((m) => ({ default: m.AppShell })),
  { ssr: false }
);

export function AppShellClient({ children }: { children: React.ReactNode }) {
  return <AppShellDynamic>{children}</AppShellDynamic>;
}

