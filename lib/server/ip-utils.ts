import { headers } from "next/headers";

/**
 * Extracts the client IP address from request headers.
 * Works with proxies like Vercel, Nginx, or Cloudflare.
 */
export async function getClientIp(): Promise<string> {
  const headerList = await headers();
  
  // Potential IP headers from various proxies/environments
  const checkHeaders = [
    "x-forwarded-for",
    "x-real-ip",
    "cf-connecting-ip", // Cloudflare
    "true-client-ip",  // Various
    "x-client-ip",
    "next-client-ip"
  ];

  for (const headerName of checkHeaders) {
    const value = headerList.get(headerName);
    if (value) {
      if (headerName === "x-forwarded-for") {
        return value.split(",")[0].trim();
      }
      return value.trim();
    }
  }

  return "127.0.0.1"; // Localhost fallback
}

