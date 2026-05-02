import { NextRequest, NextResponse } from "next/server";
import { getTenantIdFromHeaders } from "@/lib/server/api-utils";
import { createUserData, deleteUserData, getUsersData, updateUserData } from "@/lib/server/ticketing-service";
import { getSessionUserFromCookies } from "@/lib/server/auth";

export async function GET() {
  try {
    const session = await getSessionUserFromCookies();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });
    }

    // Only admins and managers can list all users
    if (session.role !== 'super_admin' && session.role !== 'terminal_manager') {
      return NextResponse.json({ ok: false, error: "Permission denied" }, { status: 403 });
    }

    const tenantId = session.tenantId || await getTenantIdFromHeaders() || 'ferry';
    const users = await getUsersData(tenantId);
    return NextResponse.json({ ok: true, users });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to load users" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionUserFromCookies();
    if (!session || (session.role !== 'super_admin' && session.role !== 'terminal_manager')) {
      return NextResponse.json({ ok: false, error: "Permission denied" }, { status: 403 });
    }

    const tenantId = session.tenantId || await getTenantIdFromHeaders() || 'ferry';
    const body = await request.json();
    if (tenantId) body.tenantId = tenantId;
    const user = await createUserData(body);
    return NextResponse.json({ ok: true, user });
  } catch (error) {
    console.error("POST /api/users error:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to create user" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getSessionUserFromCookies();
    if (!session || (session.role !== 'super_admin' && session.role !== 'terminal_manager')) {
      return NextResponse.json({ ok: false, error: "Permission denied" }, { status: 403 });
    }

    const body = await request.json();
    const user = await updateUserData(body);
    return NextResponse.json({ ok: true, user });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to update user" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getSessionUserFromCookies();
    if (!session || (session.role !== 'super_admin' && session.role !== 'terminal_manager')) {
      return NextResponse.json({ ok: false, error: "Permission denied" }, { status: 403 });
    }

    const { id } = await request.json();
    await deleteUserData(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to delete user" },
      { status: 500 }
    );
  }
}
