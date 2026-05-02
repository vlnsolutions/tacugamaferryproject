import { NextRequest, NextResponse } from "next/server";
import { getSessionUserFromCookies } from "@/lib/server/auth";
import { getDashboardSummaryData } from "@/lib/server/ticketing-service";

export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    
    console.log(`[API/DASHBOARD] Loading summary for tenant: ${tenantId}, user: ${user?.username || 'anonymous'}`);
    const summary = await getDashboardSummaryData(user || undefined, tenantId);
    return NextResponse.json({ ok: true, summary });
  } catch (error: any) {
    console.error("================ DASHBOARD ERROR ================");
    console.error("[API/DASHBOARD] Summary Error:", error);
    if (error instanceof Error) {
      console.error("[API/DASHBOARD] Stack Trace:", error.stack);
    }
    console.error("=================================================");
    return NextResponse.json(
      { 
        ok: false, 
        error: error instanceof Error ? error.message : "Failed to load dashboard summary",
        stack: process.env.NODE_ENV === 'development' ? error?.stack : undefined
      },
      { status: 500 }
    );
  }
}
