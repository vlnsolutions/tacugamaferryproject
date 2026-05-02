"use client";

import { useEffect } from "react";
import { useTenant } from "@/hooks/use-tenant";

export default function SalesRedirect() {
  const { activeTenant } = useTenant();
  
  useEffect(() => {
    const slug = activeTenant?.slug || "ferry";
    window.location.href = `/${slug}/sales`;
  }, [activeTenant]);

  return <div className="p-8 text-center text-slate-500 font-bold">Redirecting to tenant sales terminal...</div>;
}
