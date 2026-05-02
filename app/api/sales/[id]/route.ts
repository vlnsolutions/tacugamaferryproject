import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseSetup, getSaleById } from "@/lib/server/ticketing-service";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await ensureDatabaseSetup();
    const { id } = await params;
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';

    const sale = await getSaleById(id, tenantId);

    if (!sale) {
      return NextResponse.json({ ok: false, error: "Sale record not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, sale });
  } catch (error) {
    console.error("[API/SALES/ID] GET Error:", error);
    return NextResponse.json({ ok: false, error: "Internal Server Error" }, { status: 500 });
  }
}
