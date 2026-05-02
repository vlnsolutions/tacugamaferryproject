"use client";

import { useEffect } from "react";
import { useTenant } from "@/hooks/use-tenant";
import { ReportsPage } from "@/components/reports/reports-page";

export default function ReportsRoutePage() {
  const { activeTenant } = useTenant();

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.pathname === "/reports") {
      const slug = activeTenant?.slug || "tacugama";
      window.location.href = `/${slug}/report`;
    }
  }, [activeTenant]);

  return <ReportsPage />;
}
