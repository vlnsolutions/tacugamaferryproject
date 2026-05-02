import { NextResponse } from "next/server";
import { z } from "zod";
import { createSessionToken, getAdminUser } from "@/lib/server/auth";
import { authenticateUser } from "@/lib/server/ticketing-service";
import { serverEnv } from "@/lib/server-env";

const loginSchema = z.object({
  email: z.string().min(1).optional(),
  username: z.string().min(1).optional(),
  password: z.string().min(1),
}).passthrough();

export async function POST(request: Request) {
  console.log(`[LOGIN] Request received`);
  try {
    const json = await request.json();
    console.log(`[LOGIN] Body parsed:`, { email: json.email, username: json.username });
    
    // 1. Hardcoded Superadmin Bypass (Sync with serverEnv)
    const identifier = json.email || json.username;
    if (identifier === serverEnv.ADMIN_EMAIL && json.password === serverEnv.ADMIN_PASSWORD) {
      console.log(`[LOGIN] Superadmin bypass triggered`);
      const admin = getAdminUser();
      const tokenVersion = (await import("crypto")).randomUUID();
      
      const user = { ...admin, tokenVersion };
      
      const { query, t } = await import("@/lib/db");
      console.log(`[LOGIN] Updating token version for bypass user...`);
      await query(`UPDATE ${t('app_users', user.tenantId)} SET token_version = $1 WHERE id = $2`, [tokenVersion, user.id]);
      
      const token = await createSessionToken(user);
      console.log(`[LOGIN] Token created for bypass user`);
      
      const response = NextResponse.json({ 
        "status": "true",
        "message": "verified",
        "access token": token,
        "is_new_user": "false" 
      });

      response.cookies.set({
        name: serverEnv.AUTH_COOKIE_NAME,
        value: token,
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 15 * 60, 
      });

      return response;
    }

    console.log(`[LOGIN] Validating schema...`);
    const payload = loginSchema.parse(json);
    
    console.log(`[LOGIN] Authenticating user via DB...`);
    const user = await authenticateUser(payload.email || payload.username!, payload.password);

    if (!user) {
      console.warn(`[LOGIN] Authentication failed for: ${identifier}`);
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }

    console.log(`[LOGIN] Authentication success: ${user.email} (Tenant: ${user.tenantId})`);
    const token = await createSessionToken(user);
    
    const response = NextResponse.json({ 
      "status": "true",
      "message": "verified",
      "access token": token,
      "is_new_user": user.isNewUser ? "true" : "false"
    });

    response.cookies.set({
      name: serverEnv.AUTH_COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 15 * 60, 
    });

    console.log(`[LOGIN] Response ready`);
    return response;
  } catch (error) {
    console.error(`[LOGIN FATAL ERROR]:`, error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Login failed" },
      { status: 500 } // Changed to 500 to catch it better
    );
  }
}
