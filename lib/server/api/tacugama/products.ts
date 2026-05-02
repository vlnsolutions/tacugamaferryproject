
import { NextRequest, NextResponse } from "next/server";
import { getSessionUserFromCookies, createSessionToken, rotateSessionVersion } from "@/lib/server/auth";
import { query, t } from "@/lib/db";
import { 
    createProductData, 
    deleteProductData, 
    ensureDatabaseSetup, 
    getProductsData, 
    updateProductData 
} from "@/lib/server/ticketing-service";

const TACUGAMA_TENANT_ID = "tacugama";

export async function GET(request: NextRequest) {
  try {
    await ensureDatabaseSetup();
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    
    const products = await getProductsData(user, TACUGAMA_TENANT_ID);
    return NextResponse.json({ ok: true, products, tenant: "Tacugama Sanctuary" });
  } catch (error) {
    return NextResponse.json({ ok: false, error: "Failed to load Tacugama products" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    
    const body = await request.json();
    const product = await createProductData({ ...body, tenantId: TACUGAMA_TENANT_ID });
    
    const newTokenVersion = await rotateSessionVersion(user.id);
    const newToken = await createSessionToken({ ...user, tokenVersion: newTokenVersion });
    
    const response = NextResponse.json({ ok: true, product, token: newToken });
    response.cookies.set({ name: "ticketing_session", value: newToken, httpOnly: true, path: "/", maxAge: 300 });
    return response;
  } catch (error) {
    return NextResponse.json({ ok: false, error: "Failed to create Tacugama product" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    
    const body = await request.json();
    const product = await updateProductData({ ...body, tenantId: TACUGAMA_TENANT_ID });
    
    const newTokenVersion = await rotateSessionVersion(user.id);
    const newToken = await createSessionToken({ ...user, tokenVersion: newTokenVersion });
    
    const response = NextResponse.json({ ok: true, product, token: newToken });
    response.cookies.set({ name: "ticketing_session", value: newToken, httpOnly: true, path: "/", maxAge: 300 });
    return response;
  } catch (error) {
    return NextResponse.json({ ok: false, error: "Failed to update Tacugama product" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    
    const { id } = await request.json();
    await deleteProductData(id, TACUGAMA_TENANT_ID);
    
    const newTokenVersion = await rotateSessionVersion(user.id);
    const newToken = await createSessionToken({ ...user, tokenVersion: newTokenVersion });
    
    const response = NextResponse.json({ ok: true, token: newToken });
    response.cookies.set({ name: "ticketing_session", value: newToken, httpOnly: true, path: "/", maxAge: 300 });
    return response;
  } catch (error) {
    return NextResponse.json({ ok: false, error: "Failed to delete Tacugama product" }, { status: 500 });
  }
}
