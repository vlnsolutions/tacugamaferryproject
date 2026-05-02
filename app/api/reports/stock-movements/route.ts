import { NextResponse } from "next/server";
import { getStockMovementsData } from "@/lib/server/ticketing-service";

export async function GET() {
  try {
    const stockMovements = await getStockMovementsData();
    return NextResponse.json({ ok: true, stockMovements });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to load movements" },
      { status: 500 }
    );
  }
}
