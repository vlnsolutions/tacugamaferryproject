import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

// Configuration
const JWT_SECRET = process.env.JWT_SECRET || "change-me-please-use-a-long-random-secret-value";
const AUTH_COOKIE_NAME = process.env.AUTH_COOKIE_NAME || "ticketing_session";
const secret = new TextEncoder().encode(JWT_SECRET);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { method } = request;

  console.log(`\n[MIDDLEWARE DEBUG] -------------------------`);
  console.log(`[MIDDLEWARE DEBUG] Path: ${pathname} | Method: ${method}`);

  // PROOF OF SECURITY: This route will ALWAYS fail to prove the middleware is alive
  if (pathname === '/api/test-security') {
    return NextResponse.json(
      { ok: false, error: "SECURITY TEST: Middleware is ACTIVE and blocking this request." },
      { status: 401 }
    );
  }

  // 1. Whitelist only login
  if (pathname.startsWith('/api/auth/login')) {
    console.log(`[MIDDLEWARE DEBUG] Whitelisted route. Access granted.`);
    return NextResponse.next();
  }

  // 2. ONLY check API routes
  if (!pathname.startsWith('/api')) {
    return NextResponse.next();
  }

  // 3. Look for token in Cookies and Headers
  const cookieToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const authHeader = request.headers.get('authorization');
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  console.log(`[MIDDLEWARE DEBUG] Cookie Token present: ${!!cookieToken}`);
  console.log(`[MIDDLEWARE DEBUG] Bearer Token present: ${!!bearerToken}`);

  const token = cookieToken || bearerToken;

  // 4. If no token found, BLOCK with 401
  if (!token) {
    console.log(`[MIDDLEWARE DEBUG] RESULT: 401 Unauthorized (No token)`);
    return NextResponse.json(
      { ok: false, error: "Unauthorized: Please login to obtain a token." },
      { status: 401 }
    );
  }

  try {
    // 5. Verify token
    await jwtVerify(token, secret);
    console.log(`[MIDDLEWARE DEBUG] RESULT: 200 OK (Valid token)`);
    return NextResponse.next();
  } catch (error) {
    console.log(`[MIDDLEWARE DEBUG] RESULT: 401 Unauthorized (Invalid/Expired token)`);
    return NextResponse.json(
      { ok: false, error: "Unauthorized: Invalid or expired token." },
      { status: 401 }
    );
  }
}

// Aggressive matcher
export const config = {
  matcher: ['/api/:path*'],
};
