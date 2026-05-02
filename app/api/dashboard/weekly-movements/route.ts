import { NextResponse } from "next/server";
import { getWeeklyMovementsData } from "@/lib/server/ticketing-service";

export async function GET() {
  try {
    const movements = await getWeeklyMovementsData();
    return NextResponse.json({ ok: true, movements });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to load movements" },
      { status: 500 }
    );
  }
}

