import { NextRequest, NextResponse } from "next/server";
import { query, ensureDatabaseSetup, t } from "@/lib/server/ticketing-service";

// GET: Return all available ticket types with their unit prices
export async function GET(request: NextRequest) {
  try {
    await ensureDatabaseSetup();
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';

    const result = await query(
      `SELECT id, name, selling_price as price, category_name as travel_class, unit
       FROM ${t('products', tenantId)}
       WHERE status != 'inactive'
       ORDER BY category_name ASC, name ASC`,
      []
    );

    return NextResponse.json({
      ok: true,
      ticketTypes: result.rows.map((r: any) => ({
        typeId: r.id,
        name: r.name,
        price: Number(r.price),
        travelClass: r.travel_class,
      }))
    });
  } catch (error) {
    return NextResponse.json({ ok: false, error: "Failed to load ticket prices" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureDatabaseSetup();
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';
    const { items } = await request.json();

    if (!items || !Array.isArray(items)) {
      return NextResponse.json({ ok: false, error: "Items array is required" }, { status: 400 });
    }

    const typeIds = items.map((i: any) => i.typeId);
    
    // Fetch prices for all requested ticket types
    const productsResult = await query(
      `SELECT id, name, selling_price FROM ${t('products', tenantId)} WHERE id = ANY($1)`,
      [typeIds]
    );

    const products = productsResult.rows;
    let totalAmount = 0;
    const breakdown = items.map((item: any) => {
      const product = products.find((p: any) => p.id === item.typeId);
      const price = product ? Number(product.selling_price) : 0;
      const subtotal = price * (item.quantity || 1);
      totalAmount += subtotal;
      
      return {
        typeId: item.typeId,
        name: product ? product.name : "Unknown",
        unitPrice: price,
        quantity: item.quantity || 1,
        subtotal
      };
    });

    return NextResponse.json({
      ok: true,
      totalAmount,
      breakdown
    });
  } catch (error) {
    console.error("[API/TICKETS/PRICE] POST Error:", error);
    return NextResponse.json({ ok: false, error: "Failed to calculate price" }, { status: 500 });
  }
}
