import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionUserFromCookies } from "@/lib/server/auth";
import { updateUserData, deleteUserData, createUserData, getUserProfileData } from "@/lib/server/ticketing-service";
import { serverEnv } from "@/lib/server-env";

export async function GET() {
  try {
    const session = await getSessionUserFromCookies();
    if (!session) return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });

    const user = await getUserProfileData(session.id);
    if (!user) return NextResponse.json({ ok: false, error: "User not found" }, { status: 404 });

    return NextResponse.json({ ok: true, user });
  } catch (error) {
    return NextResponse.json({ ok: false, error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionUserFromCookies();

    // Allow creation if:
    // 1. No one is logged in (self-registration)
    // 2. An admin/super_admin is logged in (provisioning)
    const canCreate = !session || session.role === 'admin' || session.role === 'super_admin';

    if (!canCreate) {
      return NextResponse.json({ ok: false, error: "Permission denied" }, { status: 403 });
    }

    const body = await request.json();
    const user = await createUserData(body);
    return NextResponse.json({ ok: true, user });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Failed to create profile" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getSessionUserFromCookies();
    if (!session) return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });

    const body = await request.json();
    // Force update to the current user's ID
    const updatedUser = await updateUserData({ ...body, id: session.id });
    return NextResponse.json({ ok: true, user: updatedUser });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Failed to update profile" }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const session = await getSessionUserFromCookies();
    if (!session) return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });

    await deleteUserData(session.id);

    // Logout the user
    const cookieStore = await cookies();
    cookieStore.delete(serverEnv.AUTH_COOKIE_NAME);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ ok: false, error: "Failed to delete profile" }, { status: 500 });
  }
}
