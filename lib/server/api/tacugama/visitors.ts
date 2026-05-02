import { NextRequest, NextResponse } from "next/server";
import { getSessionUserFromCookies, createSessionToken, rotateSessionVersion } from "@/lib/server/auth";
import { 
  getVisitorEntriesData, 
  checkInVisitorData, 
  checkOutVisitorData, 
  getVisitorStatsData,
  ensureDatabaseSetup 
} from "@/lib/server/ticketing-service";

const TACUGAMA_TENANT_ID = "tacugama";

export async function GET(request: NextRequest) {
  try {
    await ensureDatabaseSetup();
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode");
    
    if (mode === "stats") {
      const stats = await getVisitorStatsData(TACUGAMA_TENANT_ID);
      return NextResponse.json({ ok: true, stats });
    }
    
    const entries = await getVisitorEntriesData(TACUGAMA_TENANT_ID);
    return NextResponse.json({ ok: true, entries });
  } catch (error) {
    return NextResponse.json({ ok: false, error: "Failed to load visitor data" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    
    const body = await request.json();
    const entry = await checkInVisitorData(body, user.name, TACUGAMA_TENANT_ID);
    
    const newTokenVersion = await rotateSessionVersion(user.id);
    const newToken = await createSessionToken({ ...user, tokenVersion: newTokenVersion });
    
    const response = NextResponse.json({ ok: true, entry, token: newToken });
    response.cookies.set({
      name: "ticketing_session",
      value: newToken,
      httpOnly: true,
      path: "/",
      maxAge: 300
    });
    return response;
  } catch (error) {
    return NextResponse.json({ ok: false, error: "Failed to check in visitor" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    
    const { id } = await request.json();
    const entry = await checkOutVisitorData(id, user.name, TACUGAMA_TENANT_ID);
    
    const newTokenVersion = await rotateSessionVersion(user.id);
    const newToken = await createSessionToken({ ...user, tokenVersion: newTokenVersion });
    
    const response = NextResponse.json({ ok: true, entry, token: newToken });
    response.cookies.set({
      name: "ticketing_session",
      value: newToken,
      httpOnly: true,
      path: "/",
      maxAge: 300
    });
    return response;
  } catch (error) {
    return NextResponse.json({ ok: false, error: "Failed to check out visitor" }, { status: 500 });
  }
}
