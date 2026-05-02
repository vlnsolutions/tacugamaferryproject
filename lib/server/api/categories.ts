import { NextRequest, NextResponse } from "next/server";
import { getTenantIdFromHeaders } from "@/lib/server/api-utils";
import { createCategoryData, deleteCategoryData, getCategoriesData, updateCategoryData } from "@/lib/server/ticketing-service";

export async function GET() {
  try {
    const tenantId = await getTenantIdFromHeaders() || 'ferry';
    const categories = await getCategoriesData(tenantId);
    return NextResponse.json({ ok: true, categories });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to load categories" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const tenantId = await getTenantIdFromHeaders() || 'ferry';
    const body = await request.json();
    if (tenantId) body.tenantId = tenantId;
    const category = await createCategoryData(body);
    return NextResponse.json({ ok: true, category });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to create category" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const category = await updateCategoryData(body);
    return NextResponse.json({ ok: true, category });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to update category" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { id } = await request.json();
    await deleteCategoryData(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to delete category" },
      { status: 500 }
    );
  }
}
