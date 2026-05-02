// Removed server-only

import { cookies, headers } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { serverEnv } from "@/lib/server-env";
import type { SessionUser, UserRole } from "@/lib/types";

const secret = new TextEncoder().encode(serverEnv.JWT_SECRET);

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function getAdminUser(): SessionUser {
  return {
    id: "user-admin",
    username: serverEnv.ADMIN_EMAIL,
    email: serverEnv.ADMIN_EMAIL,
    name: serverEnv.ADMIN_NAME,
    role: "super_admin",
    initials: getInitials(serverEnv.ADMIN_NAME),
    outletId: "terminal-ftn-central",
    outletName: "Freetown Terminal",
    canApprove: true,
    permissions: ["*"], // Super admin gets all
    tenantId: "ferry",
  };
}

export async function createSessionToken(user: SessionUser) {
  return new SignJWT(user)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(secret);
}

export async function verifySessionToken(token: string) {
  const { payload } = await jwtVerify(token, secret);

  return {
    id: String(payload.id || ""),
    username: String(payload.username || payload.email || ""),
    email: payload.email ? String(payload.email) : undefined,
    name: String(payload.name || ""),
    role: String(payload.role || "staff"),
    initials: String(payload.initials || ""),
    outletId: payload.outletId ? String(payload.outletId) : undefined,
    outletName: payload.outletName ? String(payload.outletName) : undefined,
    canApprove: Boolean(payload.canApprove),
    permissions: Array.isArray(payload.permissions) ? (payload.permissions as string[]) : [],
    tenantId: String(payload.tenantId || "ferry"),
    tokenVersion: payload.tokenVersion ? String(payload.tokenVersion) : undefined,
  } satisfies SessionUser;
}

export async function getSessionUserFromCookies() {
  const cookieStore = await cookies();
  
  // 1. PRIORITIZE Authorization Header (for API clients like Thunder Client)
  const authHeader = (await headers()).get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;
  
  // 2. FALLBACK to Cookie (for browser sessions)
  const cookieToken = cookieStore.get(serverEnv.AUTH_COOKIE_NAME)?.value;
  
  const token = bearerToken || cookieToken;
  const source = bearerToken ? "Header" : "Cookie";

  if (!token) return null;

  try {
    const user = await verifySessionToken(token);
    
    // 3. STRICT VERSION CHECK (Tenant-Aware)
    const { query, t } = await import("@/lib/db");
    const result = await query(
      `SELECT token_version FROM ${t('app_users', user.tenantId)} WHERE id = $1 AND is_active = true`, 
      [user.id]
    );
    
    const dbVersion = result.rows[0]?.token_version;
    
    console.log(`[AUTH] Checking ${source} Token | User: ${user.username} | Tenant: ${user.tenantId} | TokenVer: ${user.tokenVersion} | DBVer: ${dbVersion}`);

    if (!dbVersion || dbVersion !== user.tokenVersion) {
      console.warn(`[AUTH] INVALID SESSION: Version mismatch. Revoking access.`);
      return null;
    }
    
    return user;
  } catch (error) {
    console.error(`[AUTH] Token Verification Failed:`, error instanceof Error ? error.message : "Unknown error");
    return null;
  }
}

/**
 * Manually burns the current token version and generates a new one.
 * Use this for POST/PUT/DELETE actions to enforce single-use security.
 */
export async function rotateSessionVersion(userId: string, tenantId: string = 'ferry') {
  const { query, t } = await import("@/lib/db");
  const { randomUUID } = await import("crypto");
  const newTokenVersion = randomUUID();
  
  await query(`UPDATE ${t('app_users', tenantId)} SET token_version = $1 WHERE id = $2`, [newTokenVersion, userId]);
  console.log(`[AUTH] Token Rotated for User ${userId} in tenant ${tenantId}. Old version is now burned.`);
  return newTokenVersion;
}
