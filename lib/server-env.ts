// Removed server-only

import { z } from "zod";

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  DIRECT_URL: z.string().optional(),
  JWT_SECRET: z.string().min(16).default("change-me-please-use-a-long-random-secret-value"),
  AUTH_COOKIE_NAME: z.string().default("ticketing_session"),
  ADMIN_EMAIL: z.string().email().default("admin@vlnsolutions.com"),
  ADMIN_PASSWORD: z.string().min(6).default("admin123"),
  ADMIN_NAME: z.string().default("Musa Noah Mentor"),
  ADMIN_ROLE: z.string().default("super_admin"),
});

export const serverEnv = serverEnvSchema.parse({
  DATABASE_URL: process.env.DATABASE_URL,
  DIRECT_URL: process.env.DIRECT_URL || process.env.DATABASE_URL,
  JWT_SECRET: process.env.JWT_SECRET || undefined,
  AUTH_COOKIE_NAME: process.env.AUTH_COOKIE_NAME || undefined,
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || process.env.NEXT_PUBLIC_LOGIN_EMAIL || undefined,
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || process.env.NEXT_PUBLIC_LOGIN_PASSWORD || undefined,
  ADMIN_NAME: process.env.ADMIN_NAME || process.env.NEXT_PUBLIC_USER_NAME || undefined,
  ADMIN_ROLE: process.env.ADMIN_ROLE || process.env.NEXT_PUBLIC_USER_ROLE || undefined,
});
