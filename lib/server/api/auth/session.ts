import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSessionUserFromCookies, verifySessionToken } from "@/lib/server/auth";
import { serverEnv } from "@/lib/server-env";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(serverEnv.AUTH_COOKIE_NAME)?.value;

    const user = await getSessionUserFromCookies();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json({ ok: true, user });
  } catch (error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
