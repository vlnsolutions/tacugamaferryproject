
import { NextRequest, NextResponse } from "next/server";
import { getSessionUserFromCookies, createSessionToken, rotateSessionVersion } from "@/lib/server/auth";
import { createSaleData, deleteSaleData, ensureDatabaseSetup, getSalesData, updateSaleData } from "@/lib/server/ticketing-service";

const FERRY_TENANT_ID = "ferry";

export async function GET(request: NextRequest) {
  try {
    await ensureDatabaseSetup();
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized: Please login" }, { status: 401 });
    
    const sales = await getSalesData(user, FERRY_TENANT_ID);
    return NextResponse.json({ ok: true, sales, tenant: "Great Scarcies Ferry" });
  } catch (error) {
    console.error("[API/FERRY/SALES] GET Error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to load Ferry sales" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized: Session stale" }, { status: 401 });
    
    const body = await request.json();
    const sale = await createSaleData({ ...body, tenantId: FERRY_TENANT_ID }, user);
    
    const newTokenVersion = await rotateSessionVersion(user.id);
    const newToken = await createSessionToken({ ...user, tokenVersion: newTokenVersion });
    
    const response = NextResponse.json({ 
      ok: true, 
      sale, 
      token: newToken,
      message: "Ferry sale recorded successfully" 
    });
    
    response.cookies.set({
      name: "ticketing_session",
      value: newToken,
      httpOnly: true,
      path: "/",
      maxAge: 300
    });
    response.headers.set("X-New-Token", newToken);
    
    return response;
  } catch (error) {
    console.error("[API/FERRY/SALES] POST Error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to create Ferry sale" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized: Session stale" }, { status: 401 });
    
    const body = await request.json();
    const sale = await updateSaleData({ ...body, tenantId: FERRY_TENANT_ID });
    
    const newTokenVersion = await rotateSessionVersion(user.id);
    const newToken = await createSessionToken({ ...user, tokenVersion: newTokenVersion });
    
    const response = NextResponse.json({ ok: true, sale, token: newToken, message: "Ferry sale updated" });
    response.cookies.set({
      name: "ticketing_session",
      value: newToken,
      httpOnly: true,
      path: "/",
      maxAge: 300
    });
    response.headers.set("X-New-Token", newToken);
    return response;
  } catch (error) {
    console.error("[API/FERRY/SALES] PUT Error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to update Ferry sale" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized: Session stale" }, { status: 401 });
    
    const { id } = await request.json();
    await deleteSaleData(id, FERRY_TENANT_ID);
    
    const newTokenVersion = await rotateSessionVersion(user.id);
    const newToken = await createSessionToken({ ...user, tokenVersion: newTokenVersion });
    
    const response = NextResponse.json({ ok: true, token: newToken, message: "Ferry sale deleted" });
    response.cookies.set({
      name: "ticketing_session",
      value: newToken,
      httpOnly: true,
      path: "/",
      maxAge: 300
    });
    response.headers.set("X-New-Token", newToken);
    return response;
  } catch (error) {
    console.error("[API/FERRY/SALES] DELETE Error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to delete Ferry sale" },
      { status: 500 }
    );
  }
}
