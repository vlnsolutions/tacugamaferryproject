import { NextRequest, NextResponse } from "next/server";
import { getRoutesData, createRouteData, updateRouteData, deleteRouteData } from "@/lib/server/routes-service";

export async function GET(request: NextRequest) {
  try {
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const routes = await getRoutesData(tenantId);
    return NextResponse.json({ ok: true, routes });
  } catch (error) {
    console.error("[API/ROUTES] GET Error:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to load routes" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const body = await request.json();
    const route = await createRouteData(body, tenantId);
    return NextResponse.json({ ok: true, route });
  } catch (error) {
    console.error("[API/ROUTES] POST Error:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to create route" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const body = await request.json();
    const route = await updateRouteData(body, tenantId);
    return NextResponse.json({ ok: true, route });
  } catch (error) {
    console.error("[API/ROUTES] PUT Error:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to update route" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const { id } = await request.json();
    await deleteRouteData(id, tenantId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[API/ROUTES] DELETE Error:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to delete route" },
      { status: 500 }
    );
  }
}
