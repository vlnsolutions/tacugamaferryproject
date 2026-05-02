import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { ensureDatabaseSetup } from "@/lib/server/ticketing-service";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await ensureDatabaseSetup();
    const { id } = await params;
    const tenantId = request.headers.get("X-Tenant-Id") || 'ferry';

    const result = await query(
      `SELECT id, sku, name, selling_price as price, unit, category_name as category
       FROM products 
       WHERE id = $1 
       AND tenant_id = $2 
       AND category_name IN ('Ticket', 'Vehicle', 'Tour', 'Ferry')
       LIMIT 1;`,
      [id, tenantId]
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ ok: false, error: "Price item not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, item: result.rows[0] });
  } catch (error) {
    console.error("[API/TICKETS/PRICE/ID] GET Error:", error);
    return NextResponse.json({ ok: false, error: "Internal Server Error" }, { status: 500 });
  }
}
