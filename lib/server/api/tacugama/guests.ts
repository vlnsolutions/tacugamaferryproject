import { NextRequest, NextResponse } from "next/server";
import { getSessionUserFromCookies, createSessionToken, rotateSessionVersion } from "@/lib/server/auth";
import { getGuestProfilesData, upsertGuestProfileData, ensureDatabaseSetup } from "@/lib/server/ticketing-service";

const TACUGAMA_TENANT_ID = "tacugama";

export async function GET(request: NextRequest) {
  try {
    await ensureDatabaseSetup();
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    
    const guests = await getGuestProfilesData(TACUGAMA_TENANT_ID);
    return NextResponse.json({ ok: true, guests });
  } catch (error) {
    return NextResponse.json({ ok: false, error: "Failed to load guests" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    
    const body = await request.json();
    const guest = await upsertGuestProfileData(body, TACUGAMA_TENANT_ID);
    
    // Rotate token on write
    const newTokenVersion = await rotateSessionVersion(user.id);
    const newToken = await createSessionToken({ ...user, tokenVersion: newTokenVersion });
    
    const response = NextResponse.json({ ok: true, guest, token: newToken });
    response.cookies.set({
      name: "ticketing_session",
      value: newToken,
      httpOnly: true,
      path: "/",
      maxAge: 300
    });
    return response;
  } catch (error) {
    return NextResponse.json({ ok: false, error: "Failed to save guest" }, { status: 500 });
  }
}
