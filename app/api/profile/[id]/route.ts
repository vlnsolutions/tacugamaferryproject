import { NextRequest, NextResponse } from "next/server";
import { getSessionUserFromCookies } from "@/lib/server/auth";
import { getUserProfileData } from "@/lib/server/ticketing-service";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSessionUserFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });
    }

    const { id } = await params;
    const user = await getUserProfileData(id);

    if (!user) {
      return NextResponse.json({ ok: false, error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      user
    });
  } catch (error) {
    console.error("[API/PROFILE/ID] GET Error:", error);
    return NextResponse.json({ ok: false, error: "Internal Server Error" }, { status: 500 });
  }
}
