import { NextResponse } from "next/server";
import { getAuditLog } from "@/lib/server/inventory-service";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const auditLog = await getAuditLog(id);
    if (!auditLog) {
      return NextResponse.json({ ok: false, error: "Log not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, auditLog });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}
