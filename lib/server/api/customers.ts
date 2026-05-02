import { NextRequest, NextResponse } from "next/server";
import { getTenantIdFromHeaders } from "@/lib/server/api-utils";
import { createCustomerData, deleteCustomerData, getCustomersData, updateCustomerData } from "@/lib/server/ticketing-service";

export async function GET() {
  try {
    const tenantId = await getTenantIdFromHeaders() || 'ferry';
    console.log(`[API/CUSTOMERS] Loading customers for tenant: ${tenantId}`);
    const customers = await getCustomersData(tenantId);
    return NextResponse.json({ ok: true, customers });
  } catch (error: any) {
    console.error("================ CUSTOMERS ERROR ================");
    console.error("[API/CUSTOMERS] Error:", error);
    if (error instanceof Error) {
      console.error("[API/CUSTOMERS] Stack Trace:", error.stack);
    }
    console.error("=================================================");
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to load customers" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const tenantId = await getTenantIdFromHeaders() || 'ferry';
    const body = await request.json();
    if (tenantId) body.tenantId = tenantId;
    const customer = await createCustomerData(body);
    return NextResponse.json({ ok: true, customer });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to create customer" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const customer = await updateCustomerData(body);
    return NextResponse.json({ ok: true, customer });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to update customer" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { id } = await request.json();
    await deleteCustomerData(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to delete customer" },
      { status: 500 }
    );
  }
}
