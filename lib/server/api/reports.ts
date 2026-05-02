import { NextResponse } from "next/server";
import { getSessionUserFromCookies } from "@/lib/server/auth";
import { getReportsData, getTicketingReportData } from "@/lib/server/ticketing-service";
import { getTenantIdFromHeaders } from "@/lib/server/api-utils";

export async function GET() {
  try {
    const user = await getSessionUserFromCookies();
    const tenantId = await getTenantIdFromHeaders() || 'ferry';
    
    console.log(`[API/REPORTS] Loading reports for tenant: ${tenantId}, user: ${user?.username || 'anonymous'}`);
    
    const [baseReports, ticketingReports] = await Promise.all([
      getReportsData(user || undefined, tenantId),
      getTicketingReportData(tenantId)
    ]);

    return NextResponse.json({ 
      ok: true, 
      reports: {
        ...baseReports,
        ticketing: ticketingReports
      } 
    });
  } catch (error: any) {
    console.error("================ REPORTS ERROR ================");
    console.error("[API/REPORTS] Error:", error);
    if (error instanceof Error) {
      console.error("[API/REPORTS] Stack Trace:", error.stack);
    }
    console.error("===============================================");
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to load reports" },
      { status: 500 }
    );
  }
}
