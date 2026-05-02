import { NextRequest, NextResponse } from "next/server";
import { createVesselData, deleteVesselData, getVesselsData } from "@/lib/server/ticketing-service";
import { getTenantIdFromHeaders } from "@/lib/server/api-utils";

export async function GET() {
  try {
    const tenantId = await getTenantIdFromHeaders();
    const vessels = await getVesselsData(tenantId);
    return NextResponse.json({ ok: true, vessels });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to load vessels" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const tenantId = await getTenantIdFromHeaders();
    if (!tenantId) return NextResponse.json({ ok: false, error: "Tenant ID required" }, { status: 400 });
    
    const body = await request.json();
    body.tenantId = tenantId;
    
    const vessel = await createVesselData(body);
    return NextResponse.json({ ok: true, vessel });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to create vessel" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const tenantId = await getTenantIdFromHeaders();
    const { id } = await request.json();
    await deleteVesselData(id, tenantId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to delete vessel" },
      { status: 500 }
    );
  }
}
