import { NextRequest, NextResponse } from "next/server";
import { getSessionUserFromCookies, createSessionToken, rotateSessionVersion } from "@/lib/server/auth";
import { createSaleData, deleteSaleData, ensureDatabaseSetup, getSalesData, updateSaleData } from "@/lib/server/ticketing-service";

const TACUGAMA_TENANT_ID = "tacugama";

export async function GET(request: NextRequest) {
  try {
    await ensureDatabaseSetup();
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized: Please login" }, { status: 401 });
    
    // Strictly fetch only Tacugama data
    const sales = await getSalesData(user, TACUGAMA_TENANT_ID);
    
    return NextResponse.json({ ok: true, sales, tenant: "Tacugama Sanctuary" });
  } catch (error) {
    console.error("[API/TACUGAMA/SALES] GET Error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to load Tacugama sales" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized: Session stale" }, { status: 401 });
    
    const body = await request.json();
    
    // Force the Tacugama tenant ID
    const sale = await createSaleData({ ...body, tenantId: TACUGAMA_TENANT_ID }, user);
    
    // Apply strict single-use rotation
    const newTokenVersion = await rotateSessionVersion(user.id);
    const newToken = await createSessionToken({ ...user, tokenVersion: newTokenVersion });
    
    const response = NextResponse.json({ 
      ok: true, 
      sale, 
      token: newToken,
      message: "Tacugama sale recorded successfully" 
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
    console.error("[API/TACUGAMA/SALES] POST Error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to create Tacugama sale" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized: Session stale" }, { status: 401 });
    
    const body = await request.json();
    const sale = await updateSaleData({ ...body, tenantId: TACUGAMA_TENANT_ID });
    
    const newTokenVersion = await rotateSessionVersion(user.id);
    const newToken = await createSessionToken({ ...user, tokenVersion: newTokenVersion });
    
    const response = NextResponse.json({ ok: true, sale, token: newToken, message: "Tacugama sale updated" });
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
    console.error("[API/TACUGAMA/SALES] PUT Error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to update Tacugama sale" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized: Session stale" }, { status: 401 });
    
    const { id } = await request.json();
    await deleteSaleData(id, TACUGAMA_TENANT_ID);
    
    const newTokenVersion = await rotateSessionVersion(user.id);
    const newToken = await createSessionToken({ ...user, tokenVersion: newTokenVersion });
    
    const response = NextResponse.json({ ok: true, token: newToken, message: "Tacugama sale deleted" });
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
    console.error("[API/TACUGAMA/SALES] DELETE Error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to delete Tacugama sale" },
      { status: 500 }
    );
  }
}
