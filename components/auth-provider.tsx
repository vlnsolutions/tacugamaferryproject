"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { useRouter, usePathname } from "next/navigation";
import { appConfig } from "@/lib/env";
import type { AppUser, UserRole } from "@/lib/types";

type AuthUser = Pick<AppUser, "id" | "username" | "name" | "email" | "initials" | "role" | "outletId" | "outletName" | "canApprove" | "permissions">;

interface AuthContextValue {
  isAuthenticated: boolean;
  user: AuthUser | null;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
  initialHasSession = false,
}: {
  children: ReactNode;
  initialHasSession?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isBrowser = typeof window !== "undefined";
  const hasCachedSession =
    isBrowser && sessionStorage.getItem(appConfig.authStorageKey) === "true";

  const [isAuthenticated, setIsAuthenticated] = useState(initialHasSession);
  const [user, setUser] = useState<AuthContextValue["user"]>(null);
  const [isLoading, setIsLoading] = useState(pathname !== "/login");

  useEffect(() => {
    let cancelled = false;
    const shouldSkipSessionFetch = pathname === "/login" && !initialHasSession;

    async function hydrateSession() {
      if (shouldSkipSessionFetch) {
        if (!cancelled) {
          setIsLoading(false);
        }
        return;
      }

      try {
        const response = await fetch("/api/auth/session", {
          credentials: "include",
          cache: "default",
        });

        if (!response.ok) {
          if (!cancelled) {
            sessionStorage.removeItem(appConfig.authStorageKey);
            setIsAuthenticated(false);
            setUser(null);
          }
          return;
        }

        const data = await response.json();

        if (!cancelled) {
          sessionStorage.setItem(appConfig.authStorageKey, "true");
          setIsAuthenticated(true);
          setUser(data.user);
        }
      } catch {
        if (!cancelled) {
          sessionStorage.removeItem(appConfig.authStorageKey);
          setIsAuthenticated(false);
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    hydrateSession();

    return () => {
      cancelled = true;
    };
  }, [initialHasSession, pathname]);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated && pathname !== "/login") {
      router.replace("/login");
    }
  }, [isAuthenticated, isLoading, pathname, router]);

  const login = useCallback(
    async (identifier: string, password: string) => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: identifier, password }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.error || "Invalid username or password");
      }

      sessionStorage.setItem(appConfig.authStorageKey, "true");
      setIsAuthenticated(true);
      setUser(data.user);
      router.replace("/");
    },
    [router]
  );

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } finally {
      sessionStorage.removeItem(appConfig.authStorageKey);
      setIsAuthenticated(false);
      setUser(null);
      router.replace("/login");
    }
  }, [router]);

  if (isLoading && pathname !== "/login") {
    return (
      <div className="flex h-dvh items-center justify-center bg-background">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

