"use client";

import { LoginForm } from "@/components/login/login-form";
import { LoginHero } from "@/components/login/login-hero";

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh bg-background">
      <LoginHero />

      <div className="flex w-full items-center justify-center px-6 py-10 lg:w-1/2 lg:px-16 xl:px-24">
        <div className="w-full max-w-[400px]">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}

