import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/components/auth-provider";
import { TenantProvider } from "@/hooks/use-tenant";
import { appConfig } from "@/lib/env";
import "./globals.css";

const _plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const _jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: appConfig.appName,
  description: appConfig.appDescription,
};

export const viewport: Viewport = {
  themeColor: "#1a1f3a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const initialHasSession = cookieStore.has(process.env.AUTH_COOKIE_NAME || "inventory_session");

  return (
    <html lang="en">
      <body className={`${_plusJakartaSans.variable} ${_jetbrainsMono.variable} font-sans antialiased`}>
        <AuthProvider initialHasSession={initialHasSession}>
          <TenantProvider>
            {children}
            <Toaster position="top-right" richColors />
          </TenantProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

