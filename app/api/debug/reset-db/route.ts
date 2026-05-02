import { NextResponse } from "next/server";
import { resetDatabase } from "@/lib/server/ticketing-service";

export async function POST() {
  try {
    await resetDatabase();
    return NextResponse.json({
      ok: true,
      message: "Database has been completely reset and refreshed with the new Ticketing schema."
    });
  } catch (error) {
    console.error("[DB Reset Error]:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Reset failed" },
      { status: 500 }
    );
  }
}
