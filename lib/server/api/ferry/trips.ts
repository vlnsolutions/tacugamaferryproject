
import { NextRequest, NextResponse } from "next/server";
import { getSessionUserFromCookies } from "@/lib/server/auth";
import { 
    createTripData, 
    deleteTripData, 
    ensureDatabaseSetup, 
    getTripsData, 
    updateTripData 
} from "@/lib/server/ticketing-service";

const FERRY_TENANT_ID = "ferry";

export async function GET(request: NextRequest) {
  try {
    await ensureDatabaseSetup();
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    
    const { searchParams } = new URL(request.url);
    const routeId = searchParams.get("routeId") || undefined;
    
    const trips = await getTripsData(FERRY_TENANT_ID, routeId);
    return NextResponse.json({ ok: true, trips, tenant: "Great Scarcies Ferry" });
  } catch (error) {
    console.error("[API/FERRY/TRIPS] GET Error:", error);
    return NextResponse.json({ ok: false, error: "Failed to load Ferry trips" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    
    const body = await request.json();
    const trip = await createTripData(body, FERRY_TENANT_ID);
    
    return NextResponse.json({ ok: true, trip, message: "Ferry trip scheduled successfully" });
  } catch (error) {
    console.error("[API/FERRY/TRIPS] POST Error:", error);
    return NextResponse.json({ ok: false, error: "Failed to create Ferry trip" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    
    const body = await request.json();
    const { id, ...data } = body;
    
    if (!id) return NextResponse.json({ ok: false, error: "Trip ID is required" }, { status: 400 });
    
    const trip = await updateTripData(id, data, FERRY_TENANT_ID);
    return NextResponse.json({ ok: true, trip, message: "Ferry trip updated" });
  } catch (error) {
    console.error("[API/FERRY/TRIPS] PUT Error:", error);
    return NextResponse.json({ ok: false, error: "Failed to update Ferry trip" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    
    const { id } = await request.json();
    if (!id) return NextResponse.json({ ok: false, error: "Trip ID is required" }, { status: 400 });
    
    await deleteTripData(id, FERRY_TENANT_ID);
    return NextResponse.json({ ok: true, message: "Ferry trip deleted" });
  } catch (error) {
    console.error("[API/FERRY/TRIPS] DELETE Error:", error);
    return NextResponse.json({ ok: false, error: "Failed to delete Ferry trip" }, { status: 500 });
  }
}
