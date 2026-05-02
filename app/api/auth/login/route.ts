
import { POST } from "@/lib/server/api/auth/login";
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ ok: true, message: "Login route is ALIVE" });
}

export { POST };
