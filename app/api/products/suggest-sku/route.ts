import { NextRequest, NextResponse } from "next/server";
import { suggestNextSkuData } from "@/lib/server/sku-utils";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const name = searchParams.get("name");

  if (!name) {
    return NextResponse.json({ ok: true, sku: "" });
  }

  try {
    const sku = await suggestNextSkuData(name);
    return NextResponse.json({ ok: true, sku });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to suggest SKU" },
      { status: 500 }
    );
  }
}

