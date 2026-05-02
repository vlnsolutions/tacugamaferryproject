import { NextResponse } from "next/server";
import { createSaleData } from "@/lib/server/ticketing-service";

export async function GET() {
  try {
    const saleData = {
      customer: "Test",
      soldBy: "Test",
      paymentType: "CASH",
      status: "completed",
      tenantId: "ferry",
      items: [{
        productId: "tk-ferry-adult-gen",
        quantity: 1,
        unitPrice: 40,
        routeId: "route-ab-lg"
      }]
    };
    const result = await createSaleData(saleData);
    return NextResponse.json({ ok: true, result });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message, stack: error.stack });
  }
}
