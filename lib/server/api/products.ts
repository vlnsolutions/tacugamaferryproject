import { NextRequest, NextResponse } from "next/server";
import { createProductData, deleteProductData, getProductsData, updateProductData } from "@/lib/server/ticketing-service";
import { getSessionUserFromCookies } from "@/lib/server/auth";
import { getTenantIdFromHeaders } from "@/lib/server/api-utils";

export async function GET() {
  try {
    const user = await getSessionUserFromCookies();
    const tenantId = await getTenantIdFromHeaders();
    const products = await getProductsData(user, tenantId);
    return NextResponse.json({ ok: true, products });
  } catch (error) {
    console.error("[API Products GET Error]:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to load products" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    const tenantId = await getTenantIdFromHeaders();
    const body = await request.json();
    
    // Auto-assign outlet if user is not super_admin and has an outlet
    if (user && user.role !== 'super_admin' && user.outletId && !body.outletId) {
      body.outletId = user.outletId;
    }

    if (tenantId) {
      body.tenantId = tenantId;
    }
    
    const product = await createProductData(body);
    return NextResponse.json({ ok: true, product });
  } catch (error) {
    console.error("[API Products POST Error]:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to create product" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    const tenantId = await getTenantIdFromHeaders();
    const body = await request.json();

    if (tenantId) body.tenantId = tenantId;

    // Prevent non-admins from changing the outlet if they are assigned to one
    if (user && user.role !== 'super_admin' && user.outletId) {
      body.outletId = user.outletId;
    }

    const product = await updateProductData(body);
    return NextResponse.json({ ok: true, product });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to update product" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { id } = await request.json();
    const tenantId = await getTenantIdFromHeaders();
    await deleteProductData(id, tenantId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to delete product" },
      { status: 500 }
    );
  }
}
