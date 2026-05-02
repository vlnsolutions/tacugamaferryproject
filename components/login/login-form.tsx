"use client";

import { useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/components/auth-provider";
import { appConfig } from "@/lib/env";

export function LoginForm() {
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [identifier, setIdentifier] = useState(appConfig.loginEmail);
  const [password, setPassword] = useState(appConfig.loginPassword);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    try {
      await login(identifier, password);
    } catch {
      // handle error
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div>
      <div className="mb-10">
        <h1 className="text-[2.1rem] font-semibold tracking-[-0.03em] text-foreground">
          Welcome back
        </h1>
        <p className="mt-2 text-lg text-muted-foreground">
          Sign in to your account to continue
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <div className="flex flex-col gap-2.5">
          <Label
            htmlFor="identifier"
            className="text-sm font-semibold text-foreground"
          >
            Username or Email<span className="text-destructive">*</span>
          </Label>
          <Input
            id="identifier"
            type="text"
            value={identifier}
            placeholder="Username or Email"
            onChange={(e) => setIdentifier(e.target.value)}
            required
            autoComplete="username"
            className="h-12 rounded-lg border border-input bg-secondary px-4 text-sm text-foreground shadow-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/30"
          />
        </div>

        <div className="flex flex-col gap-2.5">
          <Label
            htmlFor="password"
            className="text-sm font-semibold text-foreground"
          >
            Password<span className="text-destructive">*</span>
          </Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="h-12 rounded-lg border border-input bg-secondary px-4 pr-12 text-sm text-foreground shadow-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/30"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="h-[18px] w-[18px]" />
              ) : (
                <Eye className="h-[18px] w-[18px]" />
              )}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          disabled={isLoading || !identifier || !password}
          className="mt-1 h-12 w-full rounded-lg text-sm font-semibold"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Signing In
            </>
          ) : (
            <>
              Sign In
              <ArrowRight className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <p className="mt-10 text-center text-sm font-semibold text-muted-foreground">
        Powered and Copyright &copy; by {appConfig.companyName}. All Rights Reserved.
      </p>
    </div>
  );
}


