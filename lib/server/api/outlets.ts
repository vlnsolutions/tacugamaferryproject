import { NextRequest, NextResponse } from "next/server";
import { createOutletData, deleteOutletData, getOutletsData, updateOutletData } from "@/lib/server/ticketing-service";
import { getTenantIdFromHeaders } from "@/lib/server/api-utils";

export async function GET(request: NextRequest) {
  try {
    const tenantId = request.headers.get("x-tenant-id") || 'ferry';
    const outlets = await getOutletsData(tenantId);
    return NextResponse.json({ ok: true, outlets });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to load outlets" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const tenantId = await getTenantIdFromHeaders();
    const body = await request.json();
    const outlet = await createOutletData({ ...body, tenantId });
    return NextResponse.json({ ok: true, outlet });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to create outlet" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const tenantId = await getTenantIdFromHeaders();
    const body = await request.json();
    const outlet = await updateOutletData({ ...body, tenantId });
    return NextResponse.json({ ok: true, outlet });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to update outlet" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const tenantId = await getTenantIdFromHeaders();
    const { id } = await request.json();
    await deleteOutletData(id, tenantId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to delete outlet" },
      { status: 500 }
    );
  }
}

