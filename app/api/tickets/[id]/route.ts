import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseSetup, getTicketById } from "@/lib/server/ticketing-service";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await ensureDatabaseSetup();
    const { id } = await params;
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';

    const ticket = await getTicketById(id, tenantId);

    if (!ticket) {
      return NextResponse.json({ ok: false, error: "Ticket not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, ticket });
  } catch (error) {
    console.error("[API/TICKETS/ID] GET Error:", error);
    return NextResponse.json({ ok: false, error: "Internal Server Error" }, { status: 500 });
  }
}
