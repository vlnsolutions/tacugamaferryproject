import { NextRequest, NextResponse } from "next/server";
import { suggestNextSaleNumberData } from "@/lib/server/sku-utils";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const tenantId = searchParams.get("tenantId") || "ferry";
    const saleNumber = await suggestNextSaleNumberData(tenantId);
    return NextResponse.json({ ok: true, saleNumber });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to suggest sale number" },
      { status: 500 }
    );
  }
}

