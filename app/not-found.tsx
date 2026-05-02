"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Boxes,
  FolderKanban,
  Grid2x2,
  Shield,
  ShoppingCart,
  SquareChartGantt,
  TrendingUp,
  WalletCards,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageFooter } from "@/components/page-footer";
import { appConfig } from "@/lib/env";

const quickLinks = [
  { href: "/", label: "Dashboard", icon: Grid2x2 },
  { href: "/products", label: "Products", icon: Boxes },
  { href: "/categories", label: "Categories", icon: WalletCards },
  { href: "/stock", label: "Stock", icon: TrendingUp },
  { href: "/sales", label: "Sales", icon: ShoppingCart },
  { href: "/reports", label: "Reports", icon: SquareChartGantt },
];

export default function NotFound() {
  const router = useRouter();

  return (
    <div className="min-h-dvh bg-[#dfe2e8]">
      <header className="border-b border-[#d8dde6] bg-[#f3f4f7]">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-[18px] border border-[#d7dce7] bg-white shadow-[0_10px_24px_rgba(15,23,42,0.06)]">
              <Boxes className="h-7 w-7 text-[#3f6ff7]" strokeWidth={1.9} />
            </div>
            <div>
              <p className="text-[1.55rem] font-semibold tracking-[-0.04em] text-[#111827]">
                {appConfig.appName}
              </p>
              <p className="text-sm text-[#6b7280]">Management System</p>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-[#e1e6ef] bg-white px-3 py-2 text-sm font-medium text-[#344054] shadow-[0_8px_20px_rgba(15,23,42,0.04)] sm:flex">
            <AlertCircle className="h-4 w-4 text-[#4d79ff]" />
            Not Found
          </div>
        </div>
      </header>

      <main className="px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        <section className="relative mx-auto flex min-h-[calc(100dvh-170px)] w-full max-w-[1600px] overflow-hidden rounded-[24px] border border-[#1b2b5c] bg-[#07183c] shadow-[0_30px_90px_rgba(7,24,60,0.22)]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,rgba(77,121,255,0.18),transparent_28%),radial-gradient(circle_at_80%_72%,rgba(255,255,255,0.06),transparent_24%),linear-gradient(180deg,#07183c_0%,#07142f_48%,#051129_100%)]" />
          <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(rgba(120,148,255,0.22)_1px,transparent_1px)] [background-size:22px_22px]" />

          <div className="relative z-10 flex w-full flex-col items-center justify-center px-6 py-12 text-center sm:px-10 lg:px-16">
            <div className="pointer-events-none absolute left-1/2 top-[9%] -translate-x-1/2 select-none text-[clamp(8rem,26vw,18rem)] font-semibold leading-none tracking-[-0.08em] text-[#16306a] opacity-55">
              404
            </div>

            <div className="relative flex h-16 w-16 items-center justify-center rounded-[20px] border border-white/10 bg-white/5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-sm sm:h-20 sm:w-20">
              <Shield className="h-8 w-8 text-[#6f94ff] sm:h-10 sm:w-10" strokeWidth={1.8} />
            </div>

            <h1 className="relative mt-8 text-[2.2rem] font-semibold tracking-[-0.05em] text-white sm:text-[3rem]">
              Page not found
            </h1>
            <p className="relative mt-4 max-w-[640px] text-[1rem] leading-8 text-[#93a8d3] sm:text-[1.08rem]">
              The route you requested doesn&apos;t exist in {appConfig.appName}. Check the URL, or use one of the navigation options below to get back into the system.
            </p>

            <div className="relative mt-10 flex flex-col items-stretch justify-center gap-3 sm:flex-row">
              <Button
                asChild
                className="h-12 rounded-[14px] bg-[linear-gradient(180deg,#4d79ff_0%,#4662ff_55%,#4a3ff0_100%)] px-7 text-[0.98rem] font-semibold text-white shadow-[0_16px_30px_rgba(77,121,255,0.25)] hover:opacity-95"
              >
                <Link href="/">
                  <FolderKanban className="mr-2 h-4 w-4" />
                  Back to Dashboard
                </Link>
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                className="h-12 rounded-[14px] border-white/10 bg-white/5 px-7 text-[0.98rem] font-semibold text-[#d9e4ff] backdrop-blur-sm hover:bg-white/10 hover:text-white"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Go Back
              </Button>
            </div>

            <div className="relative mt-16 w-full max-w-[620px] border-t border-white/10 pt-9">
              <p className="text-[0.78rem] font-semibold uppercase tracking-[0.24em] text-[#5d6f98]">
                Quick Navigation
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {quickLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="inline-flex items-center gap-2 rounded-[12px] border border-white/10 bg-white/4 px-4 py-2.5 text-sm font-medium text-[#d1dbf3] transition-colors hover:bg-white/8 hover:text-white"
                  >
                    <item.icon className="h-4 w-4 text-[#7ea0ff]" />
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="relative mt-8 w-full max-w-[620px]">
              <div className="rounded-[16px] border border-white/8 bg-white/[0.03] px-4 py-3 text-sm text-[#7f92bd] backdrop-blur-sm">
                If this happened after using a saved bookmark, update it to one of the current routes above.
              </div>
            </div>

            <div className="relative mt-8 w-full max-w-[620px]">
              <div className="border-t border-white/10 pt-5 text-center text-sm text-[#5d6f98]">
                <PageFooter />
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
