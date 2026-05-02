import { NextRequest, NextResponse } from "next/server";
import { getAuditLogs } from "@/lib/server/ticketing-service";
import { getTenantIdFromHeaders } from "@/lib/server/api-utils";

export async function GET() {
  try {
    const tenantId = await getTenantIdFromHeaders();
    const auditLogs = await getAuditLogs(tenantId);
    return NextResponse.json({ ok: true, auditLogs });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}

