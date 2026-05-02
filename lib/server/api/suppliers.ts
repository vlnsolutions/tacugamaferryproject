import { NextRequest, NextResponse } from "next/server";
import { createSupplierData, deleteSupplierData, getSuppliersData, updateSupplierData } from "@/lib/server/ticketing-service";
import { getSessionUserFromCookies } from "@/lib/server/auth";
import { getTenantIdFromHeaders } from "@/lib/server/api-utils";

export async function GET() {
  try {
    const tenantId = await getTenantIdFromHeaders();
    const suppliers = await getSuppliersData(tenantId);
    return NextResponse.json({ ok: true, suppliers });
  } catch (error) {
    console.error("[API Suppliers GET Error]:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to load suppliers" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const tenantId = await getTenantIdFromHeaders();
    const body = await request.json();
    
    if (tenantId) {
      body.tenantId = tenantId;
    }
    
    const supplier = await createSupplierData(body);
    return NextResponse.json({ ok: true, supplier });
  } catch (error) {
    console.error("[API Suppliers POST Error]:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to create supplier" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const tenantId = await getTenantIdFromHeaders();
    const body = await request.json();

    if (tenantId) {
      body.tenantId = tenantId;
    }

    const supplier = await updateSupplierData(body);
    return NextResponse.json({ ok: true, supplier });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to update supplier" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const tenantId = await getTenantIdFromHeaders();
    const { id } = await request.json();
    await deleteSupplierData(id, tenantId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to delete supplier" },
      { status: 500 }
    );
  }
}
