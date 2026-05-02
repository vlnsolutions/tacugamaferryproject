import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseSetup, getBookingById } from "@/lib/server/ticketing-service";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await ensureDatabaseSetup();
    const { id } = await params;
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';

    const booking = await getBookingById(id, tenantId);

    if (!booking) {
      return NextResponse.json({ ok: false, error: "Booking not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, booking });
  } catch (error) {
    console.error("[API/BOOKINGS/ID] GET Error:", error);
    return NextResponse.json({ ok: false, error: "Internal Server Error" }, { status: 500 });
  }
}
