import { NextResponse } from "next/server";
import { getHealthStatus } from "@/lib/server/ticketing-service";

export async function GET() {
  try {
    const health = await getHealthStatus();
    return NextResponse.json(health);
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Health check failed" },
      { status: 500 }
    );
  }
}
