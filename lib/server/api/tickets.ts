import { NextRequest, NextResponse } from "next/server";
import { getSessionUserFromCookies } from "@/lib/server/auth";
import { 
  validateTicketData, 
  getTicketsData, 
  updateTicketData, 
  deleteTicketData, 
  ensureDatabaseSetup,
  createBookingData
} from "@/lib/server/ticketing-service";

export async function GET(request: NextRequest) {
  try {
    await ensureDatabaseSetup();
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const tickets = await getTicketsData(tenantId);
    return NextResponse.json({ ok: true, tickets });
  } catch (error) {
    return NextResponse.json({ ok: false, error: "Failed to load tickets" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureDatabaseSetup();
    const user = await getSessionUserFromCookies();
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const body = await request.json();
    
    // Logic 1: Validate/Scan Ticket
    if (body.ticketNumber) {
      const scannerId = user?.name || "System";
      const ticket = await validateTicketData(body.ticketNumber, scannerId, tenantId);
      return NextResponse.json({ ok: true, ticket });
    }

    // Logic 2: Issue Ticket (if passengers provided)
    if (body.passengers) {
      const booking = await createBookingData(body, tenantId);
      return NextResponse.json({ ok: true, booking });
    }

    return NextResponse.json({ ok: false, error: "Invalid request body" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Action failed" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const body = await request.json();
    if (!body.id) return NextResponse.json({ ok: false, error: "ID required" }, { status: 400 });
    
    const ticket = await updateTicketData(body.id, body, tenantId);
    return NextResponse.json({ ok: true, ticket });
  } catch (error) {
    return NextResponse.json({ ok: false, error: "Failed to update ticket" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const { id } = await request.json();
    if (!id) return NextResponse.json({ ok: false, error: "ID required" }, { status: 400 });
    
    await deleteTicketData(id, tenantId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ ok: false, error: "Failed to delete ticket" }, { status: 500 });
  }
}
