import { NextResponse } from "next/server";
import { serverEnv } from "@/lib/server-env";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: serverEnv.AUTH_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
