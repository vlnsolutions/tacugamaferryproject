import { NextRequest, NextResponse } from "next/server";
import { getSessionUserFromCookies, createSessionToken, rotateSessionVersion } from "@/lib/server/auth";
import { createSaleData, deleteSaleData, ensureDatabaseSetup, getSalesData, updateSaleData } from "@/lib/server/ticketing-service";

export async function GET(request: NextRequest) {
  try {
    await ensureDatabaseSetup();
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized: Please login" }, { status: 401 });
    
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const sales = await getSalesData(user, tenantId);
    
    // NO ROTATION ON GET: Keep the session stable for browsing
    return NextResponse.json({ ok: true, sales });
  } catch (error) {
    console.error("[API/SALES] GET Error:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to load sales" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized: Session stale" }, { status: 401 });
    
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const body = await request.json();
    const sale = await createSaleData({ ...body, tenantId }, user);
    
    // ROTATE ON POST: Burn the current token and issue a new one
    const newTokenVersion = await rotateSessionVersion(user.id);
    const newToken = await createSessionToken({ ...user, tokenVersion: newTokenVersion });
    
    const response = NextResponse.json({ ok: true, sale, token: newToken });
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
    console.error("[API/SALES] POST Error:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to create sale" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized: Session stale" }, { status: 401 });
    
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const body = await request.json();
    const sale = await updateSaleData({ ...body, tenantId });
    
    // ROTATE ON PUT: Burn the current token and issue a new one
    const newTokenVersion = await rotateSessionVersion(user.id);
    const newToken = await createSessionToken({ ...user, tokenVersion: newTokenVersion });
    
    const response = NextResponse.json({ ok: true, sale, token: newToken });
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
    console.error("[API/SALES] PUT Error:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to update sale" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized: Session stale" }, { status: 401 });
    
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const { id } = await request.json();
    await deleteSaleData(id, tenantId);
    
    // ROTATE ON DELETE: Burn the current token and issue a new one
    const newTokenVersion = await rotateSessionVersion(user.id);
    const newToken = await createSessionToken({ ...user, tokenVersion: newTokenVersion });
    
    const response = NextResponse.json({ ok: true, token: newToken });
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
    console.error("[API/SALES] DELETE Error:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to delete sale" },
      { status: 500 }
    );
  }
}
