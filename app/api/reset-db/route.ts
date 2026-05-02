import { NextResponse } from "next/server";
import { purgeAndSeedDatabase } from "@/lib/server/ticketing-service";

export async function POST() {
  try {
    await purgeAndSeedDatabase();
    return NextResponse.json({ ok: true, message: "Database reset and seeded successfully!" });
  } catch (error) {
    console.error("[RESET DB ERROR]:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Reset failed" },
      { status: 500 }
    );
  }
}
