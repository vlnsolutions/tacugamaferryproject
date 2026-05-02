import { NextResponse } from "next/server";
import { getSessionUserFromCookies } from "@/lib/server/auth";
import { query, mapSaleRow, ensureDatabaseSetup } from "@/lib/server/ticketing-service";

export async function GET() {
  try {
    await ensureDatabaseSetup();
    const session = await getSessionUserFromCookies();
    
    if (!session) {
      return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });
    }

    // Fetch sales exclusively for the current agent
    const result = await query(
      `SELECT 
        sale_number,
        MIN(id) as id,
        STRING_AGG(product_name, ', ') as product_name,
        SUM(quantity) as quantity,
        SUM(total) as total,
        SUM(profit) as profit,
        MAX(customer) as customer,
        MAX(sold_by) as sold_by,
        MAX(sold_at) as sold_at,
        MAX(outlet_name) as outlet_name,
        MAX(status) as status,
        MAX(payment_type) as payment_type,
        MAX(date_label) as date_label,
        MAX(memo_number) as memo_number,
        MAX(signature) as signature,
        COUNT(*) as items,
        JSON_AGG(JSON_BUILD_OBJECT(
          'productName', product_name,
          'quantity', quantity,
          'unitPrice', unit_price,
          'total', total
        )) as items_list,
        (
          SELECT JSON_AGG(JSON_BUILD_OBJECT(
            'id', it.id,
            'ticketNumber', it.ticket_number,
            'qrCode', it.qr_code,
            'status', it.status
          ))
          FROM issued_tickets it
          JOIN bookings b ON it.booking_id = b.id
          WHERE b.booking_number = sales.sale_number
        ) as issued_tickets
      FROM sales
      WHERE staff_id = $1 AND tenant_id = $2
      GROUP BY sale_number
      ORDER BY MAX(sold_at) DESC;`,
      [session.id, session.tenantId]
    );

    return NextResponse.json({
      ok: true,
      sales: result.rows.map(mapSaleRow)
    });
  } catch (error) {
    console.error("[API/PROFILE/SALES] GET Error:", error);
    return NextResponse.json({ ok: false, error: "Internal Server Error" }, { status: 500 });
  }
}
