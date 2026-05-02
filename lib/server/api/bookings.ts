import { NextRequest, NextResponse } from "next/server";
import { getSessionUserFromCookies } from "@/lib/server/auth";
import { getBookingsData, createBookingData, ensureDatabaseSetup } from "@/lib/server/ticketing-service";

export async function GET(request: NextRequest) {
  try {
    await ensureDatabaseSetup();
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const bookings = await getBookingsData(tenantId);
    return NextResponse.json({ ok: true, bookings });
  } catch (error) {
    console.error("[API/BOOKINGS] GET Error:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to load bookings" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureDatabaseSetup();
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const body = await request.json();
    const booking = await createBookingData(body, tenantId);
    return NextResponse.json({ ok: true, booking });
  } catch (error) {
    console.error("[API/BOOKINGS] POST Error:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to create booking" },
      { status: 500 }
    );
  }
}
