import { NextRequest, NextResponse } from "next/server";
import { getNotifications, markNotificationRead, markAllNotificationsRead } from "@/lib/server/ticketing-service";
import { getSessionUserFromCookies } from "@/lib/server/auth";
import { getTenantIdFromHeaders } from "@/lib/server/api-utils";

export async function GET() {
  try {
    const user = await getSessionUserFromCookies();
    const tenantId = await getTenantIdFromHeaders() || 'ferry';
    
    console.log(`[API/NOTIFICATIONS] Loading notifications for tenant: ${tenantId}, user: ${user?.username || 'anonymous'}`);
    const notifications = await getNotifications(user?.id, tenantId);
    return NextResponse.json({ ok: true, notifications });
  } catch (error: any) {
    console.error("================ NOTIFICATIONS ERROR ================");
    console.error("GET /api/notifications error:", error);
    return NextResponse.json({ ok: false, error: error.message || "Failed to fetch notifications" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { id, all } = await req.json();
    const tenantId = await getTenantIdFromHeaders() || 'ferry';
    
    if (all) {
      await markAllNotificationsRead(tenantId);
    } else if (id) {
      await markNotificationRead(id, tenantId);
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: "Failed to update notification" }, { status: 500 });
  }
}

