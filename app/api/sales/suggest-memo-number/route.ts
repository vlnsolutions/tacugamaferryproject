import { NextRequest, NextResponse } from "next/server";
import { suggestNextMemoNumberData } from "@/lib/server/sku-utils";

export async function GET() {
  try {
    const memoNumber = await suggestNextMemoNumberData();
    return NextResponse.json({ ok: true, memoNumber });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to suggest memo number" },
      { status: 500 }
    );
  }
}

