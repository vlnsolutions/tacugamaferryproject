import { NextRequest, NextResponse } from "next/server";
import { getTripsData, createTripData, deleteTripData, updateTripData, ensureDatabaseSetup } from "@/lib/server/ticketing-service";

export async function GET(request: NextRequest) {
  try {
    await ensureDatabaseSetup();
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const { searchParams } = new URL(request.url);
    const routeId = searchParams.get("routeId") || undefined;
    const trips = await getTripsData(tenantId, routeId);
    return NextResponse.json({ ok: true, trips });
  } catch (error) {
    console.error("[API/TRIPS] GET Error:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to load trips" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureDatabaseSetup();
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const body = await request.json();
    const trip = await createTripData(body, tenantId);
    return NextResponse.json({ ok: true, trip });
  } catch (error) {
    console.error("[API/TRIPS] POST Error:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to create trip" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await ensureDatabaseSetup();
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const { id } = await request.json();
    await deleteTripData(id, tenantId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[API/TRIPS] DELETE Error:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to delete trip" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    await ensureDatabaseSetup();
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const body = await request.json();
    const { id, ...data } = body;
    const trip = await updateTripData(id, data, tenantId);
    return NextResponse.json({ ok: true, trip });
  } catch (error) {
    console.error("[API/TRIPS] PUT Error:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to update trip" },
      { status: 500 }
    );
  }
}
