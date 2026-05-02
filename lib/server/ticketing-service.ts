// Removed server-only

import { createHash, randomUUID } from "crypto";
import { getClientIp } from "./ip-utils";
import nodemailer from "nodemailer";
import type { PoolClient } from "pg";

import { db, query, t } from "@/lib/db";
export { db, query, t };
import type { AppUser, ApprovalStatus, AuditLog, Customer, DashboardSummary, Outlet, PaymentType, Product, PurchaseRecord, SaleRecord, SaleStatus, SessionUser, StockMovement, Supplier, UserRole, WeeklyStockMovement, Vessel, Trip } from "@/lib/types";
import { appConfig } from "@/lib/env";
import { getAdminUser } from "@/lib/server/auth";
import { format } from "date-fns";
import { NotificationService } from './notification-service';



/**
 * Log an audit trail entry.
 */
export async function logAudit(
  action: string, 
  entityType: string, 
  entityId: string, 
  details?: any, 
  tenantId: string = 'ferry',
  performedBy: string = 'System'
) {
  try {
    const id = randomUUID();
    const tid = tenantId || 'ferry';
    // Ensure we are using the isolated audit_logs table
    const tableName = t('audit_logs', tid);
    
    await query(
      `INSERT INTO ${tableName} (id, action, entity_type, entity_id, performed_by, details, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, now())`,
      [id, action, entityType, entityId, performedBy, details ? JSON.stringify(details) : null]
    );
  } catch (error) {
    console.error("[logAudit Error]:", error);
    // Don't throw to avoid breaking the main operation
  }
}

type CategorySeed = {
  id: string;
  name: string;
  description: string;
  color: string;
};

type CreateCategoryInput = {
  name: string;
  code?: string;
  description?: string;
  parentId?: string;
  isActive?: boolean;
  color?: string;
};

type UpsertSupplierInput = Pick<Supplier, "name" | "contactPerson" | "phone" | "email" | "address">;
type UpsertCustomerInput = Pick<Customer, "name" | "phone" | "email" | "address">;
type UpsertOutletInput = Pick<Outlet, "name" | "code" | "address" | "isActive">;
type UpsertUserInput = Pick<AppUser, "email" | "name" | "role" | "outletId" | "isActive" | "canApprove"> & { password?: string };

const outletSeeds: Array<Pick<Outlet, "id" | "name" | "code" | "address" | "isActive">> = [
  { id: "terminal-ftn-central", name: "Freetown Terminal", code: "FTN-CENTRAL", address: "23 Wilberforce St, Freetown", isActive: true },
  { id: "terminal-gov-wharf", name: "Government Wharf", code: "GOV-WHARF", address: "Government Wharf, Freetown", isActive: true },
  { id: "terminal-lungi", name: "Lungi Terminal", code: "LUNGI-TERM", address: "Lungi Airport Area", isActive: true },
];

const userSeeds: Array<{ id: string; email: string; name: string; role: UserRole; password: string; outletId?: string; canApprove: boolean }> = [
  { id: "user-admin", email: "admin@vlnsolutions.com", name: "Musa Noah Mentor", role: "super_admin", password: "admin123", canApprove: true },
];

function hashPassword(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function generatePassword(length = 12) {
  const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+";
  let password = "";
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  return password;
}

function generateSignature(index?: number) {
  const now = new Date();
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const part = (len: number) => Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  
  // Format: IMS-YYYYMMDD-HHMMSS-XXXXXX[-INDEX]
  const stamp = format(now, "yyyyMMdd-HHmmss");
  const base = `IMS-${stamp}-${part(6)}`;
  return index !== undefined ? `${base}-${index}` : base;
}

async function sendNewUserEmail(email: string, name: string, password: string, role?: string) {
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "mail.vlnsolutions.com",
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      tls: {
        rejectUnauthorized: false // Helps with custom mail server certificates
      }
    });

    const appName = appConfig.appName;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    // Extract first name for greeting
    const firstName = name.split(" ")[0] || name;

    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.SMTP_USER || 'info@vlnsolutions.com',
      to: email,
      subject: `Welcome to ${appName}`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eef2f7; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
            <div style="background-color: #316df1; padding: 45px 20px; text-align: center; color: white;">
                <h1 style="margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.01em;">${appName}</h1>
                <p style="margin: 8px 0 0; font-size: 14px; opacity: 0.8; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600;">Account Credentials</p>
            </div>
            
            <div style="padding: 40px 35px;">
                <p style="font-size: 16px; color: #111827; margin-top: 0;">Hello <strong>${firstName},</strong></p>
                <p style="font-size: 15px; color: #4b5563; line-height: 1.5;">Your account has been created on the <strong>${appName}</strong>. Use the credentials below to log in:</p>
                
                <div style="background-color: #f8fafc; border-radius: 10px; padding: 30px; margin: 35px 0; border: 1px solid #f1f5f9;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <tr>
                            <td style="padding: 12px 0; color: #6b7280; font-size: 14px; width: 100px;">Email</td>
                            <td style="padding: 12px 0; color: #111827; font-size: 14px; font-weight: 600;">${email}</td>
                        </tr>
                        <tr>
                            <td style="padding: 12px 0; color: #6b7280; font-size: 14px;">Password</td>
                            <td style="padding: 12px 0; color: #111827; font-size: 14px; font-weight: 600; font-family: monospace;">${password}</td>
                        </tr>
                        ${role ? `
                        <tr>
                            <td style="padding: 12px 0; color: #6b7280; font-size: 14px;">Role</td>
                            <td style="padding: 12px 0; color: #111827; font-size: 14px; font-weight: 600;">${role}</td>
                        </tr>
                        ` : ""}
                    </table>
                </div>
                
                <div style="margin-top: 40px;">
                    <a href="${appUrl}" style="background-color: #316df1; color: white; padding: 14px 45px; text-decoration: none; border-radius: 8px; font-size: 15px; font-weight: 700; display: inline-block;">Login to Dashboard</a>
                </div>
            </div>
            
            <div style="background-color: #f8fafc; padding: 25px; text-align: center; border-top: 1px solid #f1f5f9;">
                <p style="margin: 0; font-size: 12px; color: #94a3b8;">&copy; ${new Date().getFullYear()} VLN Solutions. This is an automated notification.</p>
            </div>
        </div>
      `,
    };

    console.log(`[SMTP] Attempting to send credentials to ${email}...`);
    await transporter.sendMail(mailOptions);
    console.log(`[SMTP SUCCESS] Credentials delivered to ${email}`);
    console.log(`[EMAIL SUCCESS] Sent credentials to ${email}`);
  } catch (error) {
    console.error(`[EMAIL ERROR] Failed to send email to ${email}:`, error);
    // Log additional details for debugging
    console.log(`[EMAIL FALLBACK] Credentials for ${name} (${email}): ${password}`);
  }
}

function toSaleStatus(value?: string): SaleStatus {
  return value === "standby" ? "standby" : "completed";
}

function mapCategoryRow(row: any): any {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    description: row.description,
    color: row.color,
    isActive: row.is_active,
    parentId: row.parent_id,
    productCount: parseInt(String(row.product_count || 0)),
    totalStockVolume: parseInt(String(row.total_stock_volume || 0))
  };
}

function toApprovalStatus(value?: string): ApprovalStatus {
  return value === "approved" ? "approved" : "pending";
}

const categoryMeta: Record<string, Omit<CategorySeed, "id" | "name">> = {
  Electronics: {
    description: "Electronic devices and accessories",
    color: "#356af5",
  },
  Furniture: {
    description: "Office and home furniture",
    color: "#22a35f",
  },
  "Office Supplies": {
    description: "Paper, pens, and other office essentials",
    color: "#8b5cf6",
  },
};

let bootstrapPromise: Promise<void> | null = null;

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function toCategoryId(name: string) {
  return `cat-${slugify(name)}`;
}

function getCategorySeed(name: string): CategorySeed {
  return {
    id: toCategoryId(name),
    name,
    description: categoryMeta[name]?.description || `${name} inventory group`,
    color: categoryMeta[name]?.color || "#4d79ff",
  };
}

async function ensureCategoryRecord(client: PoolClient, categoryName: string, tenantId: string = 'ferry') {
  const category = getCategorySeed(categoryName);
  await client.query(
    `
      INSERT INTO ${t('categories', tenantId)} (id, name, description, color, code, is_active)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (id) DO UPDATE
      SET name = EXCLUDED.name,
          description = EXCLUDED.description,
          color = EXCLUDED.color;
    `,
    [category.id, category.name, category.description, category.color, slugify(categoryName).toUpperCase(), true]
  );

  return category;
}

async function ensureCustomerRecord(client: PoolClient, customerName: string, tenantId: string = 'ferry') {
  const trimmedName = customerName.trim();
  if (!trimmedName) {
    throw new Error("Customer name is required");
  }

  const existing = await client.query(`SELECT * FROM ${t('customers', tenantId)} WHERE LOWER(name) = LOWER($1) LIMIT 1;`, [trimmedName]);
  if (existing.rows[0]) {
    return existing.rows[0];
  }

  const result = await client.query(
    `
      INSERT INTO ${t('customers', tenantId)} (id, name, phone, email, address, created_at, updated_at)
      VALUES ($1, $2, '', '', '', now(), now())
      RETURNING *;
    `,
    [randomUUID(), trimmedName]
  );

  return result.rows[0];
}

function parseSaleDateLabel(value: string) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

function toProductStatus(qtyOnHand: number, reorderPoint: number): Product["status"] {
  if (qtyOnHand <= 0) {
    return "out_of_stock";
  }

  if (qtyOnHand <= reorderPoint) {
    return "low_stock";
  }

  return "in_stock";
}

function calculateProfitPerUnit(unitCost: number, sellingPrice: number) {
  return Number((sellingPrice - unitCost).toFixed(2));
}

function deriveSellingPrice(unitCost: number, currency: Product["currency"]) {
  if (currency === "USD") {
    return Number((unitCost * 1.18).toFixed(2));
  }

  return Number((unitCost * 1.12).toFixed(2));
}

function normalizePaymentType(value?: string): PaymentType {
  if (value === "orange_money" || value === "afri_money" || value === "other_digital") {
    return value;
  }

  return "cash";
}

export async function ensureDatabaseSetup() {
  if (bootstrapPromise) {
    console.log("[DB] ensureDatabaseSetup: Already in progress or completed. Waiting...");
    return bootstrapPromise;
  }
  console.log("[DB] ensureDatabaseSetup: Starting new bootstrap...");
  bootstrapPromise = bootstrapDatabase();
  return bootstrapPromise;
}


async function bootstrapDatabase() {
  console.log("[DB] [START] Starting database bootstrap process...");
  let client;
  try {
    client = await db.connect();
    console.log("[DB] [SUCCESS] Connected to database for bootstrap.");
  } catch (e: any) {
    console.error("[DB] [ERROR] Failed to connect for bootstrap:", e.message);
    bootstrapPromise = null;
    throw e;
  }

  try {
    // 1. GLOBAL TABLES (Truly shared system tables if any)
    console.log("[DB] Creating system metadata tables...");
    // We keep no global user tables anymore as per user request for full isolation

    // 2. TENANT-SPECIFIC TABLES
    const tenants = ['ferry', 'tacugama'];
    for (const tid of tenants) {
      console.log(`[DB] Bootstrapping tables for tenant: ${tid}`);
      
      // Tenant-specific Users
      await client.query(`
        CREATE TABLE IF NOT EXISTS ${tid}_app_users (
          id TEXT PRIMARY KEY,
          username TEXT UNIQUE NOT NULL,
          email TEXT UNIQUE,
          name TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'sales_staff',
          initials TEXT NOT NULL,
          is_active BOOLEAN NOT NULL DEFAULT true,
          password_hash TEXT NOT NULL,
          outlet_id TEXT,
          can_approve BOOLEAN NOT NULL DEFAULT false,
          token_version TEXT,
          last_login TIMESTAMP WITH TIME ZONE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
        );

        CREATE TABLE IF NOT EXISTS ${tid}_roles (
          id TEXT PRIMARY KEY,
          name TEXT UNIQUE NOT NULL,
          description TEXT,
          permissions TEXT[] DEFAULT '{}',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
        );

        CREATE TABLE IF NOT EXISTS ${tid}_system_settings (
          id TEXT PRIMARY KEY,
          value JSONB NOT NULL,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
        );

        CREATE TABLE IF NOT EXISTS ${tid}_notifications (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          message TEXT NOT NULL,
          type TEXT NOT NULL,
          status TEXT DEFAULT 'unread',
          user_id TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
        );
      `);

      // Audit Logs
      await client.query(`
        CREATE TABLE IF NOT EXISTS ${tid}_audit_logs (
          id TEXT PRIMARY KEY,
          action TEXT NOT NULL,
          entity_type TEXT NOT NULL,
          entity_id TEXT NOT NULL,
          performed_by TEXT NOT NULL,
          details JSONB,
          ip_address TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
        );
      `);

      // Outlets
      await client.query(`
        CREATE TABLE IF NOT EXISTS ${tid}_outlets (
          id text PRIMARY KEY,
          name text UNIQUE NOT NULL,
          code text UNIQUE NOT NULL,
          address text NOT NULL DEFAULT '',
          is_active boolean NOT NULL DEFAULT true,
          created_at timestamptz NOT NULL DEFAULT now(),
          updated_at timestamptz NOT NULL DEFAULT now()
        );
      `);

      // Categories
      await client.query(`
        CREATE TABLE IF NOT EXISTS ${tid}_categories (
          id text PRIMARY KEY,
          parent_id text REFERENCES ${tid}_categories(id) ON DELETE SET NULL,
          name text UNIQUE NOT NULL,
          code text UNIQUE NOT NULL,
          description text NOT NULL DEFAULT '',
          color text NOT NULL DEFAULT '#3b82f6',
          is_active boolean NOT NULL DEFAULT true,
          created_at timestamptz NOT NULL DEFAULT now()
        );
      `);

      // Suppliers
      await client.query(`
        CREATE TABLE IF NOT EXISTS ${tid}_suppliers (
          id text PRIMARY KEY,
          name text NOT NULL,
          contact_person text,
          phone text,
          email text,
          address text,
          created_at timestamp with time zone DEFAULT now(),
          updated_at timestamp with time zone DEFAULT now()
        );
      `);

      // Customers
      await client.query(`
        CREATE TABLE IF NOT EXISTS ${tid}_customers (
          id text PRIMARY KEY,
          name text UNIQUE NOT NULL,
          phone text NOT NULL DEFAULT '',
          email text NOT NULL DEFAULT '',
          address text NOT NULL DEFAULT '',
          created_at timestamptz NOT NULL DEFAULT now(),
          updated_at timestamptz NOT NULL DEFAULT now()
        );
      `);

      // Products
      await client.query(`
        CREATE TABLE IF NOT EXISTS ${tid}_products (
          id text PRIMARY KEY,
          sku text UNIQUE NOT NULL,
          name text NOT NULL,
          category_id text REFERENCES ${tid}_categories(id) ON DELETE SET NULL,
          category_name text NOT NULL,
          unit text NOT NULL,
          qty_on_hand integer NOT NULL DEFAULT 0,
          reorder_point integer NOT NULL DEFAULT 0,
          unit_cost numeric(14, 2) NOT NULL DEFAULT 0,
          selling_price numeric(14, 2) NOT NULL DEFAULT 0,
          profit_per_unit numeric(14, 2) NOT NULL DEFAULT 0,
          currency text NOT NULL DEFAULT 'SLE',
          status text NOT NULL DEFAULT 'in_stock',
          location_id text,
          outlet_id text REFERENCES ${tid}_outlets(id) ON DELETE SET NULL,
          supplier_id text REFERENCES ${tid}_suppliers(id) ON DELETE SET NULL,
          supplier_price numeric(14, 2) DEFAULT 0,
          created_at timestamptz NOT NULL DEFAULT now(),
          updated_at timestamptz NOT NULL DEFAULT now()
        );
      `);

      // Sales
      await client.query(`
        CREATE TABLE IF NOT EXISTS ${tid}_sales (
          id text PRIMARY KEY,
          sale_number text NOT NULL,
          signature text UNIQUE NOT NULL,
          product_id text,
          product_name text NOT NULL DEFAULT '',
          quantity integer NOT NULL DEFAULT 0,
          unit_price numeric(14, 2) NOT NULL DEFAULT 0,
          customer text NOT NULL,
          payment_type text NOT NULL DEFAULT 'cash',
          outlet_id text,
          outlet_name text NOT NULL DEFAULT '',
          staff_id text,
          memo_number text,
          status text NOT NULL DEFAULT 'completed',
          approval_status text NOT NULL DEFAULT 'pending',
          items integer NOT NULL,
          total numeric(14, 2) NOT NULL,
          profit numeric(14, 2) NOT NULL,
          sold_by text NOT NULL,
          sold_at timestamptz NOT NULL,
          date_label text NOT NULL,
          route_id text,
          updated_at timestamptz NOT NULL DEFAULT now()
        );
      `);

      // Ticketing specific tables (Vessels, Routes, etc.)
      await client.query(`
        CREATE TABLE IF NOT EXISTS ${tid}_vessels (
          id text PRIMARY KEY,
          name text NOT NULL,
          capacity integer NOT NULL,
          vehicle_capacity integer DEFAULT 0,
          created_at timestamptz DEFAULT now()
        );

        CREATE TABLE IF NOT EXISTS ${tid}_routes (
          id text PRIMARY KEY,
          origin text NOT NULL,
          destination text NOT NULL,
          duration_minutes integer,
          created_at timestamptz DEFAULT now()
        );

        CREATE TABLE IF NOT EXISTS ${tid}_schedules (
          id text PRIMARY KEY,
          route_id text REFERENCES ${tid}_routes(id) ON DELETE CASCADE,
          vessel_id text REFERENCES ${tid}_vessels(id) ON DELETE SET NULL,
          departure_time time NOT NULL,
          days_of_week integer[] DEFAULT '{1,2,3,4,5,6,7}',
          is_active boolean DEFAULT true,
          created_at timestamptz DEFAULT now()
        );

        CREATE TABLE IF NOT EXISTS ${tid}_trips (
          id text PRIMARY KEY,
          schedule_id text REFERENCES ${tid}_schedules(id),
          vessel_id text REFERENCES ${tid}_vessels(id),
          vessel_name text,
          departure_date date NOT NULL,
          departure_time time,
          status text NOT NULL DEFAULT 'scheduled',
          capacity integer NOT NULL DEFAULT 100,
          booked_count integer DEFAULT 0,
          created_at timestamptz DEFAULT now()
        );

        CREATE TABLE IF NOT EXISTS ${tid}_bookings (
          id text PRIMARY KEY,
          booking_number text NOT NULL,
          customer_id text REFERENCES ${tid}_customers(id),
          customer_name text,
          trip_id text REFERENCES ${tid}_trips(id),
          total_amount numeric(14, 2) NOT NULL DEFAULT 0,
          payment_status text DEFAULT 'pending',
          booking_status text DEFAULT 'pending',
          payment_type text DEFAULT 'cash',
          created_at timestamptz DEFAULT now(),
          updated_at timestamptz DEFAULT now()
        );

        CREATE TABLE IF NOT EXISTS ${tid}_issued_tickets (
          id text PRIMARY KEY,
          booking_id text REFERENCES ${tid}_bookings(id) ON DELETE CASCADE,
          ticket_number text UNIQUE NOT NULL,
          ticket_type_id text REFERENCES ${tid}_products(id),
          passenger_name text,
          vehicle_reg text,
          status text NOT NULL DEFAULT 'valid',
          qr_code text,
          scanned_at timestamptz,
          scanned_by text,
          created_at timestamptz DEFAULT now()
        );

        CREATE TABLE IF NOT EXISTS ${tid}_payments (
          id text PRIMARY KEY,
          booking_id text REFERENCES ${tid}_bookings(id) ON DELETE CASCADE,
          amount numeric(14, 2) NOT NULL,
          method text NOT NULL DEFAULT 'cash',
          reference text,
          status text DEFAULT 'completed',
          created_at timestamptz DEFAULT now()
        );
      `);

      // Tacugama specific
      if (tid === 'tacugama') {
        await client.query(`
          CREATE TABLE IF NOT EXISTS ${tid}_guest_profiles (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            phone TEXT,
            email TEXT,
            country TEXT DEFAULT 'Sierra Leone',
            category TEXT NOT NULL DEFAULT 'Tourist',
            notes TEXT,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            UNIQUE(name, phone)
          );

          CREATE TABLE IF NOT EXISTS ${tid}_visitor_entries (
            id TEXT PRIMARY KEY,
            guest_id TEXT REFERENCES ${tid}_guest_profiles(id),
            sale_id TEXT REFERENCES ${tid}_sales(id),
            status TEXT NOT NULL DEFAULT 'checked_in',
            check_in_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            check_out_at TIMESTAMP WITH TIME ZONE,
            checked_in_by TEXT NOT NULL,
            checked_out_by TEXT,
            group_size INTEGER NOT NULL DEFAULT 1,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
          );
        `);
      }
      // Purchases
      await client.query(`
        CREATE TABLE IF NOT EXISTS ${tid}_purchases (
          id text PRIMARY KEY,
          purchase_number text UNIQUE NOT NULL,
          supplier_id text REFERENCES ${tid}_suppliers(id) ON DELETE SET NULL,
          supplier_name text NOT NULL,
          product_id text REFERENCES ${tid}_products(id) ON DELETE SET NULL,
          product_name text NOT NULL,
          quantity integer NOT NULL,
          unit_cost numeric(14, 2) NOT NULL,
          total_amount numeric(14, 2) NOT NULL,
          recorded_by text NOT NULL,
          received_at timestamptz NOT NULL,
          status text NOT NULL DEFAULT 'completed',
          reference text,
          notes text,
          created_at timestamptz DEFAULT now()
        );
      `);

      // Stock Movements
      await client.query(`
        CREATE TABLE IF NOT EXISTS ${tid}_stock_movements (
          id TEXT PRIMARY KEY,
          product_id TEXT REFERENCES ${tid}_products(id) ON DELETE CASCADE,
          product_name TEXT NOT NULL,
          sku TEXT NOT NULL,
          movement_type TEXT NOT NULL,
          qty INTEGER NOT NULL,
          reference TEXT,
          notes TEXT,
          recorded_by TEXT NOT NULL,
          moved_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
          tenant_id TEXT DEFAULT '${tid}'
        );
      `);
      console.log(`[DB] [TENANT:${tid}] Core tables verified.`);
    }

    // Phase 2: Schema Migrations (Resilient & Tenant-Aware)
    for (const tid of tenants) {
      const migrations = [
        `ALTER TABLE ${tid}_app_users ADD COLUMN IF NOT EXISTS username text;`,
        `UPDATE ${tid}_app_users SET username = email WHERE username IS NULL;`,
        `ALTER TABLE ${tid}_app_users ALTER COLUMN email DROP NOT NULL;`,
        `ALTER TABLE ${tid}_products ADD COLUMN IF NOT EXISTS outlet_id text REFERENCES ${tid}_outlets(id) ON DELETE SET NULL;`,
        `ALTER TABLE ${tid}_app_users ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();`,
        `ALTER TABLE ${tid}_app_users ADD COLUMN IF NOT EXISTS token_version TEXT;`,
        `ALTER TABLE ${tid}_products ADD COLUMN IF NOT EXISTS profit_per_unit numeric(14, 2) NOT NULL DEFAULT 0;`,
        `ALTER TABLE ${tid}_products ADD COLUMN IF NOT EXISTS reorder_point integer NOT NULL DEFAULT 0;`,
        `ALTER TABLE ${tid}_products ADD COLUMN IF NOT EXISTS qty_on_hand integer NOT NULL DEFAULT 0;`,
        `ALTER TABLE ${tid}_products ADD COLUMN IF NOT EXISTS unit text NOT NULL DEFAULT 'unit';`,
        `ALTER TABLE ${tid}_categories ADD COLUMN IF NOT EXISTS parent_id text;`,
        `ALTER TABLE ${tid}_categories ADD COLUMN IF NOT EXISTS code text;`,
        `ALTER TABLE ${tid}_suppliers ADD COLUMN IF NOT EXISTS contact_person text;`,
        `ALTER TABLE ${tid}_outlets ADD COLUMN IF NOT EXISTS address text NOT NULL DEFAULT '';`,
        `ALTER TABLE ${tid}_customers ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '';`,
        `ALTER TABLE ${tid}_sales ADD COLUMN IF NOT EXISTS signature text NOT NULL DEFAULT '';`,
        `ALTER TABLE ${tid}_sales ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();`,
        `ALTER TABLE ${tid}_sales ADD COLUMN IF NOT EXISTS product_id text;`,
        `ALTER TABLE ${tid}_sales ADD COLUMN IF NOT EXISTS sale_number text;`,
        `ALTER TABLE ${tid}_sales ADD COLUMN IF NOT EXISTS total numeric(14, 2) NOT NULL DEFAULT 0;`,
        `ALTER TABLE ${tid}_sales ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'completed';`,
        `ALTER TABLE ${tid}_sales ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'pending';`,
        `ALTER TABLE ${tid}_sales ADD COLUMN IF NOT EXISTS staff_id text;`
      ];

      for (const sql of migrations) {
        try {
          await client.query(sql);
        } catch (e: any) {
          // console.warn(`[DB:${tid}] Migration Warning: ${sql} failed - ${e?.message || 'unknown error'}`);
        }
      }
    }
    // Legacy global migrations removed for multi-tenant isolation
    // Legacy global migrations removed for multi-tenant isolation
    console.log("[DB] Processing tenant-specific data fixes...");
    for (const tid of tenants) {
      try {
        await client.query(`UPDATE ${t('products', tid)} SET profit_per_unit = ROUND(selling_price - unit_cost, 2) WHERE profit_per_unit = 0;`);
        await client.query(`UPDATE ${t('sales', tid)} SET status = 'completed' WHERE status IS NULL OR status = '';`);
      } catch (e) {
        // console.warn(`[DB:${tid}] Data Fix Warning:`, e);
      }
    }

    // Phase 4: Data Seeds
    for (const tid of tenants) {
      // Seed Outlets for Ferry
      if (tid === 'ferry') {
        for (const outlet of outletSeeds) {
          await client.query(
            `INSERT INTO ferry_outlets (id, name, code, address, is_active, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, now(), now())
             ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, code = EXCLUDED.code, updated_at = now();`,
            [outlet.id, outlet.name, outlet.code, outlet.address, outlet.isActive]
          );
        }
      }

      // Seed Users (Superadmin must exist in both silos)
      for (const seedUser of userSeeds) {
        await client.query(
          `INSERT INTO ${t('app_users', tid)} (id, username, email, name, role, initials, is_active, password_hash, outlet_id, can_approve, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, true, $7, $8, $9, now(), now())
           ON CONFLICT (username) DO UPDATE SET email = EXCLUDED.email, name = EXCLUDED.name, password_hash = EXCLUDED.password_hash, updated_at = now();`,
          [seedUser.id, seedUser.email, seedUser.email, seedUser.name, seedUser.role, getInitials(seedUser.name), hashPassword(seedUser.password), seedUser.outletId || null, seedUser.canApprove]
        );
      }

      // Seed Roles
      const roles = [
        { id: "role-super-admin", name: "super_admin", desc: "Full system access", perms: ["*"] },
        { id: "role-terminal-manager", name: "terminal_manager", desc: "Manage station operations", perms: ["Dashboard", "Sales", "Products", "Customers", "Reports"] },
        { id: "role-booking-clerk", name: "booking_clerk", desc: "Issue tickets", perms: ["Dashboard", "Sales", "Customers"] }
      ];

      for (const role of roles) {
        await client.query(
          `INSERT INTO ${t('roles', tid)} (id, name, description, permissions, created_at, updated_at)
           VALUES ($1, $2, $3, $4, now(), now())
           ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, permissions = EXCLUDED.permissions, updated_at = now();`,
          [role.id, role.name, role.desc, role.perms]
        );
      }
    }

    // Phase 5: Ticketing Seed Data
    const ferryTenant = 'ferry';
    const tacugamaTenant = 'tacugama';

    // Seed Vessels
    const vessels = [
      { id: 'vessel-mahera', name: 'MV Mahera', capacity: 200, vehicle_capacity: 15, tenant_id: ferryTenant },
      { id: 'vessel-bailor', name: 'MV Bailor Jalloh', capacity: 250, vehicle_capacity: 20, tenant_id: ferryTenant },
    ];

    for (const v of vessels) {
      await client.query(
        `INSERT INTO ${t('vessels', v.tenant_id)} (id, name, capacity, vehicle_capacity)
         VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO NOTHING`,
        [v.id, v.name, v.capacity, v.vehicle_capacity]
      );
    }

    // Seed Ticketing "Products" (Ticket Types)
    const ticketProducts = [
      { id: 'tk-ferry-adult-gen', sku: 'FER-ADULT-GEN', name: 'Ferry Adult General', category: 'Ticket', unit: 'Person', cost: 10, price: 40, tenant: ferryTenant },
      { id: 'tk-ferry-adult-vip', sku: 'FER-ADULT-VIP', name: 'Ferry Adult VIP', category: 'Ticket', unit: 'Person', cost: 20, price: 100, tenant: ferryTenant },
      { id: 'tk-ferry-child-gen', sku: 'FER-CHILD-GEN', name: 'Ferry Child General', category: 'Ticket', unit: 'Person', cost: 5, price: 20, tenant: ferryTenant },
      { id: 'tk-ferry-child-vip', sku: 'FER-CHILD-VIP', name: 'Ferry Child VIP', category: 'Ticket', unit: 'Person', cost: 10, price: 50, tenant: ferryTenant },
      { id: 'tk-ferry-car', sku: 'FER-CAR-DRIVER', name: 'Ferry Car + Driver', category: 'Vehicle', unit: 'Unit', cost: 100, price: 250, tenant: ferryTenant },
      { id: 'tk-ferry-car-vip', sku: 'FER-CAR-DRIVER-VIP', name: 'Ferry Car + Driver VIP', category: 'Vehicle', unit: 'Unit', cost: 150, price: 400, tenant: ferryTenant },
      { id: 'tk-tac-tour', sku: 'TAC-TOUR', name: 'Tacugama Guided Tour', category: 'Tour', unit: 'Person', cost: 80, price: 200, tenant: tacugamaTenant },
    ];

    for (const p of ticketProducts) {
      await client.query(
        `INSERT INTO ${t('products', p.tenant)} (id, sku, name, category_name, unit, qty_on_hand, reorder_point, unit_cost, selling_price, profit_per_unit, currency, status)
         VALUES ($1, $2, $3, $4, $5, 1000, 10, $6, $7, $8, 'SLE', 'in_stock')
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           sku = EXCLUDED.sku,
           selling_price = EXCLUDED.selling_price,
           unit_cost = EXCLUDED.unit_cost,
           profit_per_unit = EXCLUDED.profit_per_unit,
           currency = 'SLE'`,
        [p.id, p.sku, p.name, p.category, p.unit, p.cost, p.price, p.price - p.cost]
      );
    }

    // Trips will be seeded in Phase 6 with proper schedule relationships

    // Phase 6: Seed Routes & Schedules
    await client.query(`
      INSERT INTO ${t('routes', 'ferry')} (id, origin, destination, duration_minutes)
      VALUES 
        ('route-ft-tg', 'Freetown (Government Wharf)', 'Tagrin (Terminal)', 45),
        ('route-ab-lg', 'Aberdeen', 'Lungi', 30),
        ('route-lg-ab', 'Lungi', 'Aberdeen', 30)
      ON CONFLICT (id) DO NOTHING;
    `);

    await client.query(`
      INSERT INTO ${t('schedules', 'ferry')} (id, route_id, vessel_id, departure_time, days_of_week)
      VALUES 
        ('sched-morning-express', 'route-ft-tg', 'vessel-mahera', '08:00:00', '{1,2,3,4,5}'),
        ('sched-ab-morning', 'route-ab-lg', 'vessel-bailor', '09:00:00', '{1,2,3,4,5,6,7}')
      ON CONFLICT (id) DO NOTHING;
    `);

    await client.query(`
      INSERT INTO ${t('trips', 'ferry')} (id, schedule_id, vessel_id, vessel_name, departure_date, departure_time, status, capacity)
      VALUES 
        ('trip-today-1', 'sched-morning-express', 'vessel-mahera', 'MV Mahera', CURRENT_DATE, '08:00:00', 'scheduled', 120),
        ('trip-tomorrow-1', 'sched-morning-express', 'vessel-mahera', 'MV Mahera', CURRENT_DATE + 1, '08:00:00', 'scheduled', 120),
        ('trip-ab-today', 'sched-ab-morning', 'vessel-bailor', 'MV Bailor Jalloh', CURRENT_DATE, '09:00:00', 'scheduled', 150),
        ('trip-ab-tomorrow', 'sched-ab-morning', 'vessel-bailor', 'MV Bailor Jalloh', CURRENT_DATE + 1, '09:00:00', 'scheduled', 150)
      ON CONFLICT (id) DO NOTHING;
    `);

    // Phase 7: Sales & Bookings (Dependencies: Trips, Products)
    const seedTickets = [
      { id: 'tkt-seed-1', booking: 'bk-seed-1', number: 'TKT-FER-8892', type: 'tk-ferry-adult-gen', tenant: ferryTenant, signature: 'TICKET:TKT-FER-8892:SIG1' },
      { id: 'tkt-seed-2', booking: 'bk-seed-2', number: 'TKT-FER-9901', type: 'tk-ferry-adult-vip', tenant: ferryTenant, signature: 'TICKET:TKT-FER-9901:SIG2' },
    ];

    await client.query(`DELETE FROM ${t('sales', 'ferry')} WHERE id IN ('sale-seed-1', 'sale-seed-2') OR sale_number IN ('SAL-001', 'SAL-002') OR signature IN ('IMS-SEED-SAL-001', 'IMS-SEED-SAL-002')`);
    await client.query(`DELETE FROM ${t('bookings', 'ferry')} WHERE id IN ('bk-seed-1', 'bk-seed-2') OR booking_number IN ('SAL-001', 'SAL-002')`);

    await client.query(`
      INSERT INTO ${t('sales', 'ferry')} (id, sale_number, customer, total, status, items, product_name, sold_by, sold_at, profit, quantity, unit_price, date_label, signature)
      VALUES ('sale-seed-1', 'SAL-001', 'John Doe', 100, 'completed', 1, 'Ferry Standard', 'System', now(), 50, 1, 100, TO_CHAR(now(), 'YYYY-MM-DD'), 'IMS-SEED-SAL-001'),
             ('sale-seed-2', 'SAL-002', 'Jane Smith', 250, 'completed', 1, 'Ferry VIP', 'System', now(), 150, 1, 250, TO_CHAR(now(), 'YYYY-MM-DD'), 'IMS-SEED-SAL-002')
      ON CONFLICT (id) DO UPDATE SET 
        sale_number = EXCLUDED.sale_number, 
        signature = EXCLUDED.signature,
        customer = EXCLUDED.customer,
        total = EXCLUDED.total;
    `);

    await client.query(`
      INSERT INTO ${t('bookings', 'ferry')} (id, booking_number, trip_id, total_amount, booking_status, payment_status)
      VALUES ('bk-seed-1', 'SAL-001', 'trip-today-1', 100, 'confirmed', 'paid'),
             ('bk-seed-2', 'SAL-002', 'trip-today-1', 250, 'confirmed', 'paid')
      ON CONFLICT (id) DO UPDATE SET 
        booking_number = EXCLUDED.booking_number,
        trip_id = EXCLUDED.trip_id,
        total_amount = EXCLUDED.total_amount;
    `);

    await client.query(`DELETE FROM ${t('issued_tickets', 'ferry')} WHERE id IN ('tkt-seed-1', 'tkt-seed-2') OR ticket_number IN ('TKT-FER-8892', 'TKT-FER-9901')`);
    
    for (const st of seedTickets) {
      try {
        await client.query(
          `INSERT INTO ${t('issued_tickets', st.tenant)} (id, booking_id, ticket_number, ticket_type_id, status, qr_code)
           VALUES ($1, $2, $3, $4, 'valid', $5) 
           ON CONFLICT (id) DO UPDATE SET
             booking_id = EXCLUDED.booking_id,
             ticket_number = EXCLUDED.ticket_number,
             status = 'valid'`,
          [st.id, st.booking, st.number, st.type, st.signature]
        );
      } catch (e: any) {
        console.warn(`[DB] Ticket Seed Warning: Failed to insert ticket ${st.number}. Parent booking ${st.booking} may be missing. Error: ${e.message}`);
      }
    }

    // Bootstrap completed
    console.log("[DB] Database bootstrap completed successfully.");
  } catch (error: unknown) {
    console.error("[DB] Bootstrap Error:", error);
    bootstrapPromise = null;
    throw error;
  } finally {
    if (client) client.release();
  }
}

function mapProductRow(row: Record<string, any>): Product {
  const parseDate = (val: any) => {
    if (!val) return new Date().toISOString();
    const d = new Date(val);
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  };

  return {
    id: String(row.id || ''),
    sku: String(row.sku || ''),
    name: String(row.name || ''),
    category: String(row.category_name || ''),
    categoryId: String(row.category_id || ''),
    unit: String(row.unit || 'Unit'),
    qtyOnHand: Number(row.qty_on_hand || 0),
    reorderPoint: Number(row.reorder_point || 0),
    unitCost: Number(row.unit_cost || 0),
    sellingPrice: Number(row.selling_price || 0),
    profitPerUnit: Number(row.profit_per_unit || 0),
    currency: (row.currency || 'SLL') as Product["currency"],
    status: (row.status || 'in_stock') as Product["status"],
    locationId: String(row.location_id || ""),
    outletId: row.outlet_id ? String(row.outlet_id) : undefined,
    outletName: row.outlet_name ? String(row.outlet_name) : undefined,
    supplierId: row.supplier_id ? String(row.supplier_id) : undefined,
    supplierName: row.supplier_name ? String(row.supplier_name) : undefined,
    supplierPrice: (row.supplier_price !== null && row.supplier_price !== undefined) ? Number(row.supplier_price) : undefined,
    tenantId: String(row.tenant_id || 'ferry'),
    createdAt: parseDate(row.created_at),
    updatedAt: parseDate(row.updated_at),
  };
}

function mapMovementRow(row: Record<string, unknown>): StockMovement {
  const parseDate = (val: any) => {
    if (!val) return new Date().toISOString();
    const d = new Date(val);
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  };

  return {
    id: String(row.id),
    date: parseDate(row.moved_at),
    sku: String(row.sku),
    productName: String(row.product_name),
    type: String(row.movement_type) as StockMovement["type"],
    qty: Number(row.qty),
    reference: String(row.reference),
    recordedBy: String(row.recorded_by),
    notes: row.notes ? String(row.notes) : undefined,
    tenantId: String(row.tenant_id || 'ferry'),
  };
}

export function mapSaleRow(row: Record<string, any>): SaleRecord {
  const parseDate = (val: any) => {
    if (!val) return new Date().toISOString();
    const d = new Date(val);
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  };

  return {
    id: String(row.id || ''),
    saleNumber: String(row.sale_number || ''),
    signature: String(row.signature || ''),
    productId: String(row.product_id || ""),
    productName: String(row.product_name || ""),
    quantity: Number(row.quantity || row.items || 0),
    unitPrice: Number(row.unit_price || 0),
    paymentType: normalizePaymentType(String(row.payment_type || "cash")),
    outletId: String(row.outlet_id || ""),
    outletName: String(row.outlet_name || ""),
    staffId: String(row.staff_id || ""),
    memoNumber: row.memo_number ? String(row.memo_number) : undefined,
    status: toSaleStatus(String(row.status || "completed")),
    approvalStatus: toApprovalStatus(String(row.approval_status || "pending")),
    soldAt: parseDate(row.sold_at),
    items: Number(row.items || 0),
    total: Number(row.total || 0),
    profit: Number(row.profit || 0),
    soldBy: String(row.sold_by || 'System'),
    dateLabel: String(row.date_label || ''),
    tenantId: String(row.tenant_id || 'ferry'),
    itemsList: Array.isArray(row.items_list) ? row.items_list : undefined,
    issuedTickets: Array.isArray(row.issued_tickets) ? row.issued_tickets : undefined
  };
}

function mapVesselRecord(row: any): Vessel {
  return {
    id: String(row.id),
    name: String(row.name),
    capacity: Number(row.capacity),
    vehicleCapacity: Number(row.vehicle_capacity || 0),
    tenantId: String(row.tenant_id)
  };
}

function mapOutletRow(row: Record<string, unknown>): Outlet {
  const parseDate = (val: any) => {
    if (!val) return new Date().toISOString();
    const d = new Date(val);
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  };

  return {
    id: String(row.id),
    name: String(row.name),
    code: String(row.code),
    address: String(row.address || ""),
    isActive: Boolean(row.is_active),
    createdAt: parseDate(row.created_at),
    updatedAt: row.updated_at ? parseDate(row.updated_at) : undefined,
    salesCount: row.sales_count !== undefined ? Number(row.sales_count) : undefined,
    totalSalesAmount: row.total_sales_amount !== undefined ? Number(row.total_sales_amount) : undefined,
    tenantId: String(row.tenant_id || 'ferry'),
  };
}

export function mapUserRow(row: Record<string, unknown>): AppUser {
  const parseDate = (val: any) => {
    if (!val) return new Date().toISOString();
    const d = new Date(val);
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  };

  return {
    id: String(row.id),
    username: String(row.username || row.email),
    email: row.email ? String(row.email) : undefined,
    name: String(row.name),
    role: String(row.role),
    initials: String(row.initials),
    outletId: row.outlet_id ? String(row.outlet_id) : undefined,
    outletName: row.outlet_name ? String(row.outlet_name) : undefined,
    isActive: Boolean(row.is_active),
    canApprove: Boolean(row.can_approve),
    permissions: Array.isArray(row.permissions) ? row.permissions : [],
    createdAt: parseDate(row.created_at),
    updatedAt: row.updated_at ? parseDate(row.updated_at) : undefined,
    salesCount: row.sales_count !== undefined ? Number(row.sales_count) : undefined,
    salesAmount: row.sales_amount !== undefined ? Number(row.sales_amount) : undefined,
    tenantId: String(row.tenant_id || 'ferry'),
    tokenVersion: row.token_version ? String(row.token_version) : undefined,
  };
}

function mapSupplierRow(row: Record<string, unknown>): Supplier {
  const parseDate = (val: any) => {
    if (!val) return new Date().toISOString();
    const d = new Date(val);
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  };

  return {
    id: String(row.id),
    name: String(row.name),
    contactPerson: String(row.contact_person || ""),
    phone: String(row.phone || ""),
    email: String(row.email || ""),
    address: String(row.address || ""),
    createdAt: parseDate(row.created_at),
    updatedAt: row.updated_at ? parseDate(row.updated_at) : undefined,
    receiptCount: row.receipt_count !== undefined ? Number(row.receipt_count) : undefined,
    receivedUnits: row.received_units !== undefined ? Number(row.received_units) : undefined,
    tenantId: String(row.tenant_id || 'ferry'),
  };
}

function mapPurchaseRow(row: Record<string, unknown>): PurchaseRecord {
  const parseDate = (val: any) => {
    if (!val) return new Date().toISOString();
    const d = new Date(val);
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  };

  return {
    id: String(row.id),
    purchaseNumber: String(row.purchase_number),
    supplierId: String(row.supplier_id),
    supplierName: String(row.supplier_name),
    productId: String(row.product_id),
    productName: String(row.product_name),
    quantity: Number(row.quantity),
    unitCost: Number(row.unit_cost),
    totalAmount: Number(row.total_amount),
    recordedBy: String(row.recorded_by),
    receivedAt: parseDate(row.received_at),
    status: (row.status as any) || "completed",
    reference: String(row.reference || ""),
    notes: row.notes ? String(row.notes) : undefined,
    tenantId: String(row.tenant_id || 'ferry'),
  };
}

function mapCustomerRow(row: Record<string, unknown>): Customer {
  const parseDate = (val: any) => {
    if (!val) return new Date().toISOString();
    const d = new Date(val);
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  };

  return {
    id: String(row.id),
    name: String(row.name),
    phone: String(row.phone || ""),
    email: String(row.email || ""),
    address: String(row.address || ""),
    createdAt: parseDate(row.created_at),
    updatedAt: row.updated_at ? parseDate(row.updated_at) : undefined,
    totalOrders: row.total_orders !== undefined ? Number(row.total_orders) : undefined,
    totalSpent: row.total_spent !== undefined ? Number(row.total_spent) : undefined,
    lastOrderAt: row.last_order_at ? parseDate(row.last_order_at) : undefined,
    tenantId: String(row.tenant_id || 'ferry'),
  };
}

function mapBookingRow(row: any): any {
  return {
    id: String(row.id),
    booking_number: String(row.booking_number),
    customer_id: row.customer_id ? String(row.customer_id) : undefined,
    customer_name: String(row.customer_name || 'Guest'),
    trip_id: row.trip_id ? String(row.trip_id) : undefined,
    total_amount: Number(row.total_amount || 0),
    payment_status: String(row.payment_status || 'pending'),
    booking_status: String(row.booking_status || 'pending'),
    payment_type: String(row.payment_type || 'cash'),
    tenant_id: String(row.tenant_id || 'ferry'),
    created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
    route_name: row.route_name || undefined,
    departure_time: row.departure_time || undefined
  };
}

function mapAuditLogRow(row: any): AuditLog {
  return {
    id: String(row.id),
    action: String(row.action),
    entityType: String(row.entity_type),
    entityId: String(row.entity_id),
    performedBy: String(row.performed_by),
    details: row.details,
    ipAddress: row.ip_address,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString()
  };
}


export async function getAuditLogs(tenantId: string = 'ferry'): Promise<AuditLog[]> {
  await ensureDatabaseSetup();
  const result = await query(
    `SELECT * FROM ${t('audit_logs', tenantId)} ORDER BY created_at DESC;`,
    []
  );

  return result.rows.map(mapAuditLogRow);
}

export async function getAuditLog(id: string, tenantId: string = 'ferry'): Promise<AuditLog | null> {
  const result = await query(
    `SELECT * FROM ${t('audit_logs', tenantId)} WHERE id = $1 LIMIT 1;`,
    [id]
  );

  if (result.rows.length === 0) return null;
  return mapAuditLogRow(result.rows[0]);
}

export async function getNotifications(userId?: string, tenantId: string = 'ferry'): Promise<any[]> {
  await ensureDatabaseSetup();
  const sql = userId
    ? `SELECT * FROM ${t('notifications', tenantId)} WHERE (user_id = $1 OR user_id IS NULL) ORDER BY created_at DESC LIMIT 50;`
    : `SELECT * FROM ${t('notifications', tenantId)} ORDER BY created_at DESC LIMIT 50;`;
  const params = userId ? [userId] : [];
  const result = await query(sql, params);
  return result.rows;
}

export async function markNotificationRead(id: string, tenantId: string = 'ferry'): Promise<void> {
  await query(`UPDATE ${t('notifications', tenantId)} SET status = 'read' WHERE id = $1;`, [id]);
}

export async function markAllNotificationsRead(tenantId: string = 'ferry'): Promise<void> {
  await query(`UPDATE ${t('notifications', tenantId)} SET status = 'read';`, []);
}

export async function getSystemSetting(id: string, tenantId: string = 'ferry'): Promise<any | null> {
  const res = await query(`SELECT value FROM ${t('system_settings', tenantId)} WHERE id = $1`, [id]);
  return res.rows[0]?.value ?? null;
}

export async function saveSystemSetting(id: string, value: any, tenantId: string = 'ferry') {
  await query(
    `INSERT INTO ${t('system_settings', tenantId)} (id, value, updated_at) 
     VALUES ($1, $2, now()) 
     ON CONFLICT (id) DO UPDATE SET value = $2, updated_at = now()`,
    [id, JSON.stringify(value)]
  );
  await logAudit("update_settings", "system_settings", id, value, tenantId);
}



export async function getProductsData(user?: any, tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const isSuperAdmin = !user || user.role === 'super_admin';
  
  let sql = `SELECT p.*, o.name as outlet_name, s.name as supplier_name 
             FROM ${t('products', tenantId)} p 
             LEFT JOIN ${t('outlets', tenantId)} o ON p.outlet_id = o.id 
             LEFT JOIN ${t('suppliers', tenantId)} s ON p.supplier_id = s.id 
             WHERE 1=1`;
  const params: any[] = [];

  if (!isSuperAdmin && user?.outletId) {
    sql += ` AND (p.outlet_id = $1 OR p.outlet_id IS NULL)`;
    params.push(user.outletId);
  }

  sql += ` ORDER BY p.name ASC;`;

  const result = await query(sql, params);
  return result.rows.map(mapProductRow);
}

export async function createProductData(data: any) {
  const id = randomUUID();
  const profit = calculateProfitPerUnit(data.unitCost, data.sellingPrice);
  const status = toProductStatus(data.qtyOnHand, data.reorderPoint);

  const result = await query(
    `INSERT INTO ${t('products', data.tenantId)} (id, sku, name, category_id, category_name, unit, qty_on_hand, reorder_point, unit_cost, selling_price, profit_per_unit, currency, status, outlet_id, supplier_id, supplier_price, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, now(), now())
     RETURNING *;`,
    [
      id,
      data.sku,
      data.name,
      data.categoryId || null,
      data.category || 'Ticket',
      data.unit || 'Unit',
      data.qtyOnHand || 0,
      data.reorderPoint || 0,
      data.unitCost || 0,
      data.sellingPrice || 0,
      profit, // Use calculated profit
      data.currency || 'SLE',
      status, // Use calculated status
      data.outletId || null,
      data.supplierId || null,
      data.supplierPrice || 0
    ]
  );

  await logAudit("create", "product", id, data);
  return mapProductRow(result.rows[0]);
}

export async function updateProductData(data: any) {
  const tenantId = data.tenantId || 'ferry';
  const productId = data.id;

  if (!productId) throw new Error("Product ID is required for update");

  // 1. Fetch existing product to merge data
  const existingResult = await query(`SELECT * FROM ${t('products', tenantId)} WHERE id = $1`, [productId]);
  const existing = existingResult.rows[0];
  if (!existing) throw new Error(`Product not found with ID: ${productId}`);

  // 2. Merge incoming data with existing record
  const sku = data.sku || existing.sku;
  const name = data.name || existing.name;
  const categoryId = data.categoryId || existing.category_id;
  const categoryName = data.category || existing.category_name;
  const unit = data.unit || existing.unit;
  const qtyOnHand = data.qtyOnHand !== undefined ? Number(data.qtyOnHand) : Number(existing.qty_on_hand);
  const reorderPoint = data.reorderPoint !== undefined ? Number(data.reorderPoint) : Number(existing.reorder_point);
  const unitCost = data.unitCost !== undefined ? Number(data.unitCost) : Number(existing.unit_cost);
  const sellingPrice = data.sellingPrice !== undefined ? Number(data.sellingPrice) : Number(existing.selling_price);
  const currency = data.currency || existing.currency || 'SLE';
  const outletId = data.outletId || existing.outlet_id;
  const supplierId = data.supplierId || existing.supplier_id;
  const supplierPrice = data.supplierPrice !== undefined ? Number(data.supplierPrice) : Number(existing.supplier_price);

  const profit = calculateProfitPerUnit(unitCost, sellingPrice);
  const status = toProductStatus(qtyOnHand, reorderPoint);

  const result = await query(
    `UPDATE ${t('products', tenantId)} 
     SET sku = $2, name = $3, category_id = $4, category_name = $5, unit = $6, qty_on_hand = $7, reorder_point = $8, unit_cost = $9, selling_price = $10, profit_per_unit = $11, currency = $12, status = $13, outlet_id = $14, supplier_id = $15, supplier_price = $16, updated_at = now()
     WHERE id = $1
     RETURNING *;`,
    [
      productId,
      sku,
      name,
      categoryId,
      categoryName,
      unit,
      qtyOnHand,
      reorderPoint,
      unitCost,
      sellingPrice,
      profit,
      currency,
      status,
      outletId,
      supplierId,
      supplierPrice
    ]
  );

  await logAudit("update", "product", productId, data, tenantId);
  return mapProductRow(result.rows[0]);
}

export async function deleteProductData(id: string, tenantId: string = 'ferry') {
  await query(`DELETE FROM ${t('products', tenantId)} WHERE id = $1;`, [id]);
  await logAudit("delete", "product", id, undefined, tenantId);
}

export async function getSalesData(user?: AppUser | SessionUser, tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  try {
    let sql = `
      SELECT 
        sale_number,
        MIN(id) as id,
        STRING_AGG(product_name, ', ') as product_name,
        SUM(quantity) as quantity,
        SUM(total) as total,
        SUM(profit) as profit,
        MAX(customer) as customer,
        MAX(sold_by) as sold_by,
        MAX(sold_at) as sold_at,
        MAX(outlet_name) as outlet_name,
        MAX(status) as status,
        MAX(payment_type) as payment_type,
        MAX(date_label) as date_label,
        MAX(memo_number) as memo_number,
        MAX(signature) as signature,
        MAX(outlet_id) as outlet_id,
        COUNT(*) as items,
        JSON_AGG(JSON_BUILD_OBJECT(
          'productName', product_name,
          'quantity', quantity,
          'unitPrice', unit_price,
          'total', total
        )) as items_list,
        (
          SELECT JSON_AGG(JSON_BUILD_OBJECT(
            'id', it.id,
            'ticketNumber', it.ticket_number,
            'qrCode', it.qr_code,
            'status', it.status
          ))
          FROM ${t('issued_tickets', tenantId)} it
          JOIN ${t('bookings', tenantId)} b ON it.booking_id = b.id
          WHERE b.booking_number = sales.sale_number
        ) as issued_tickets
      FROM ${t('sales', tenantId)} sales
      WHERE 1=1
    `;
    const params: any[] = [];

    if (user && user.role !== 'super_admin') {
      if (user.outletId) {
        sql += ` AND outlet_id = $1`;
        params.push(user.outletId);
      } else {
        sql += ` AND staff_id = $1`;
        params.push(user.id);
      }
    }

    sql += ` GROUP BY sale_number ORDER BY MAX(sold_at) DESC;`;

    const result = await query(sql, params);
    return result.rows.map(mapSaleRow);
  } catch (error) {
    console.error("[getSalesData] Error:", error);
    throw error;
  }
}

export async function getSaleById(id: string, tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const result = await query(
    `SELECT 
        s.*,
        (
          SELECT JSON_AGG(JSON_BUILD_OBJECT(
            'id', it.id,
            'ticketNumber', it.ticket_number,
            'qrCode', it.qr_code,
            'status', it.status,
            'passengerName', it.passenger_name
          ))
          FROM ${t('issued_tickets', tenantId)} it
          JOIN ${t('bookings', tenantId)} b ON it.booking_id = b.id
          WHERE b.booking_number = s.sale_number
        ) as issued_tickets
     FROM ${t('sales', tenantId)} s
     WHERE s.id = $1 LIMIT 1;`,
    [id, tenantId]
  );

  if (result.rows.length === 0) return null;
  return mapSaleRow(result.rows[0]);
}

export async function createSaleData(data: any, user?: AppUser | SessionUser) {
  const soldAt = data.soldAt || new Date().toISOString();
  const saleNumber = data.saleNumber || `SAL-${format(new Date(soldAt), "yyyyMMdd")}-${randomUUID().slice(0, 8).toUpperCase()}`;
  const tenantId = data.tenantId || user?.tenantId || 'ferry';
  const staffId = user?.id || null;
  const soldBy = data.soldBy || user?.name || 'System';

  // Support for multiple items in a single sale transaction
  const items = Array.isArray(data.items) && data.items.length > 0 
    ? data.items 
    : [{
        productId: data.productId,
        quantity: data.quantity,
        unitPrice: data.unitPrice,
        tripId: data.tripId,
        routeId: data.routeId,
        customer: data.customer
      }];

  await query("BEGIN");
  try {
    const createdItems = [];
    let grandTotal = 0;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const id = randomUUID();
      const signature = generateSignature(i);
      const qty = Number(item.quantity || 0);
      const price = Number(item.unitPrice || 0);
      const outletId = data.outletId || user?.outletId || null;
      
      let productName = item.productName || '';
      let unitCost = 0;
      let outletName = '';

      if (item.productId) {
        const productResult = await query(`SELECT name, unit_cost FROM ${t('products', tenantId)} WHERE id = $1`, [item.productId]);
        if (productResult.rows[0]) {
          productName = productResult.rows[0].name;
          unitCost = Number(productResult.rows[0].unit_cost);
        }
      }

      if (outletId) {
        const outletResult = await query(`SELECT name FROM ${t('outlets', tenantId)} WHERE id = $1`, [outletId]);
        if (outletResult.rows[0]) {
          outletName = outletResult.rows[0].name;
        }
      }

      const total = Number((qty * price).toFixed(2));
      const profit = Number((total - (qty * unitCost)).toFixed(2));
      grandTotal += total;

      // 1. Capacity Check & Update
      if (item.tripId) {
        const tripCheck = await query(`SELECT booked_count, capacity FROM ${t('trips', tenantId)} WHERE id = $1 FOR UPDATE`, [item.tripId]);
        if (tripCheck.rows[0]) {
          const { booked_count, capacity } = tripCheck.rows[0];
          if (booked_count + qty > capacity) {
            throw new Error(`Trip capacity exceeded for product ${productName}`);
          }
          await query(`UPDATE ${t('trips', tenantId)} SET booked_count = booked_count + $1 WHERE id = $2`, [qty, item.tripId]);
        }
      }

      // 2. Insert Sale Record
      const saleResult = await query(
        `INSERT INTO ${t('sales', tenantId)} (id, sale_number, signature, product_id, product_name, quantity, unit_price, customer, payment_type, outlet_id, outlet_name, staff_id, memo_number, status, approval_status, items, total, profit, sold_by, sold_at, date_label, route_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22)
         RETURNING *;`,
        [
          id, saleNumber, signature, item.productId || null, productName, qty, price,
          item.customer || data.customer || 'Guest', data.paymentType || 'cash', outletId, outletName,
          staffId, data.memoNumber || null, data.status || 'completed', data.approvalStatus || 'pending',
          qty, total, profit, soldBy, soldAt, format(new Date(soldAt), "yyyy-MM-dd"),
          item.routeId || data.routeId || null
        ]
      );
      createdItems.push(saleResult.rows[0]);

      // 3. Create Booking
      const bookingId = randomUUID();
      await query(
        `INSERT INTO ${t('bookings', tenantId)} (id, booking_number, customer_id, customer_name, trip_id, total_amount, payment_status, booking_status)
         VALUES ($1, $2, $3, $4, $5, $6, 'paid', 'confirmed')`,
        [bookingId, saleNumber, data.customerId || null, item.customer || data.customer || 'Guest', item.tripId || null, total]
      );

      // 4. Issue Tickets
      for (let i = 0; i < qty; i++) {
        const ticketId = randomUUID();
        const ticketNumber = `TKT-${saleNumber.split('-')[1] || 'GEN'}-${randomUUID().slice(0, 8).toUpperCase()}`;
        await query(
          `INSERT INTO ${t('issued_tickets', tenantId)} (id, booking_id, ticket_number, ticket_type_id, status, qr_code)
           VALUES ($1, $2, $3, $4, 'valid', $5)`,
          [ticketId, bookingId, ticketNumber, item.productId, `TICKET:${ticketNumber}:${signature}`]
        );
      }
    }

    await query("COMMIT");
    
    // Notification for the entire sale (simplified)
    if (grandTotal > 0 && (data.customerPhone || data.customerEmail)) {
       NotificationService.send({
          recipient: data.customerPhone || data.customerEmail,
          type: 'TICKET_ISSUED',
          tenantId: tenantId,
          metadata: {
             customerName: data.customer || 'Guest',
             saleNumber: saleNumber,
             total: grandTotal,
             ticketHash: createdItems[0]?.signature || 'N/A'
          }
       }).catch(e => console.error("[Notification] Failed to dispatch:", e));
    }

    await logAudit("create", "batch_sale_and_issue_tickets", saleNumber, { saleNumber, itemCount: items.length, grandTotal }, tenantId);
    
    // Fetch issued tickets to return with the sale
    const ticketsResult = await query(
      `SELECT * FROM ${t('issued_tickets', tenantId)} WHERE booking_id IN (SELECT id FROM ${t('bookings', tenantId)} WHERE booking_number = $1)`,
      [saleNumber]
    );

    const baseSale = mapSaleRow(createdItems[0]);
    return {
      ...baseSale,
      issuedTickets: ticketsResult.rows.map((row: any) => ({
        id: row.id,
        ticketNumber: row.ticket_number,
        qrCode: row.qr_code,
        status: row.status
      }))
    };
  } catch (err) {
    await query("ROLLBACK");
    console.error("[createSaleData] Batch transaction failed:", err);
    throw err;
  }
}

export async function updateSaleData(data: any) {
  const tenantId = data.tenantId || 'ferry';
  const saleId = data.id;

  if (!saleId) throw new Error("Sale ID is required for update");

  // 1. Fetch existing sale to merge data
  const existingResult = await query(`SELECT * FROM ${t('sales', tenantId)} WHERE id = $1`, [saleId]);
  const existing = existingResult.rows[0];
  if (!existing) throw new Error(`Sale not found with ID: ${saleId}`);

  // 2. Merge incoming data with existing record
  const quantity = data.quantity !== undefined ? Number(data.quantity) : Number(existing.quantity);
  const unitPrice = data.unitPrice !== undefined ? Number(data.unitPrice) : Number(existing.unit_price);
  
  let productName = existing.product_name;
  let unitCost = existing.profit ? (Number(existing.total) - Number(existing.profit)) / Number(existing.quantity) : 0;
  let outletName = existing.outlet_name;

  if (data.productId && data.productId !== existing.product_id) {
    const productResult = await query(`SELECT name, unit_cost FROM ${t('products', tenantId)} WHERE id = $1`, [data.productId]);
    if (productResult.rows[0]) {
      productName = productResult.rows[0].name;
      unitCost = Number(productResult.rows[0].unit_cost);
    }
  }

  if (data.outletId && data.outletId !== existing.outlet_id) {
    const outletResult = await query(`SELECT name FROM ${t('outlets', tenantId)} WHERE id = $1`, [data.outletId]);
    if (outletResult.rows[0]) {
      outletName = outletResult.rows[0].name;
    }
  }

  const total = Number((quantity * unitPrice).toFixed(2));
  const profit = Number((total - (quantity * unitCost)).toFixed(2));

  const result = await query(
    `UPDATE ${t('sales', tenantId)} 
     SET sale_number = $2, product_id = $3, product_name = $4, quantity = $5, unit_price = $6, customer = $7, payment_type = $8, outlet_id = $9, outlet_name = $10, memo_number = $11, status = $12, approval_status = $13, items = $14, total = $15, profit = $16, updated_at = now()
     WHERE id = $1
     RETURNING *;`,
    [
      saleId, 
      data.saleNumber || existing.sale_number, 
      data.productId || existing.product_id, 
      productName, 
      quantity, 
      unitPrice,
      data.customer || existing.customer, 
      data.paymentType || existing.payment_type, 
      data.outletId || existing.outlet_id, 
      outletName,
      data.memoNumber || existing.memo_number, 
      data.status || existing.status, 
      data.approvalStatus || existing.approval_status,
      quantity, 
      total, 
      profit
    ]
  );

  await logAudit("update", "sale", saleId, data, tenantId);
  return mapSaleRow(result.rows[0]);
}

export async function deleteSaleData(id: string, tenantId: string = 'ferry') {
  await query(`DELETE FROM ${t('sales', tenantId)} WHERE id = $1;`, [id]);
  await logAudit("delete", "sale", id, undefined, tenantId);
}

export async function getBookingsData(tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const result = await query(
    `SELECT b.*, t.vessel_name, r.origin || ' to ' || r.destination as route_name, t.departure_time
     FROM ${t('bookings', tenantId)} b
     LEFT JOIN ${t('trips', tenantId)} t ON b.trip_id = t.id
     LEFT JOIN ${t('schedules', tenantId)} s ON t.schedule_id = s.id
     LEFT JOIN ${t('routes', tenantId)} r ON s.route_id = r.id
     ORDER BY b.created_at DESC`,
    []
  );
  return result.rows.map(mapBookingRow);
}

export async function getTripsData(tenantId: string = 'ferry', routeId?: string) {
  await ensureDatabaseSetup();
  let sql = `SELECT t.*, s.departure_time as scheduled_time, r.origin, r.destination, s.route_id, r.origin || ' to ' || r.destination as route_name
     FROM ${t('trips', tenantId)} t
     LEFT JOIN ${t('schedules', tenantId)} s ON t.schedule_id = s.id
     LEFT JOIN ${t('routes', tenantId)} r ON s.route_id = r.id
     WHERE 1=1`;
  const params: any[] = [];
  
  if (routeId) {
    sql += ` AND s.route_id = $1`;
    params.push(routeId);
  }
  
  sql += ` ORDER BY t.departure_date DESC, t.departure_time ASC;`;
  
  const result = await query(sql, params);
  return result.rows.map(mapTripRow);
}

export async function createTripData(data: any, tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const id = randomUUID();
  const result = await query(
    `INSERT INTO ${t('trips', tenantId)} (id, schedule_id, vessel_id, vessel_name, departure_date, departure_time, status, capacity)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      id, 
      data.scheduleId || null, 
      data.vesselId || null, 
      data.vesselName || 'MV Mahera', 
      data.departureDate || new Date().toISOString().split('T')[0],
      data.departureTime || '08:00:00',
      data.status || 'scheduled',
      data.capacity || 100
    ]
  );
  await logAudit("create", "trip", id, data, tenantId);
  return mapTripRow(result.rows[0]);
}

export async function deleteTripData(id: string, tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  // We need to delete related bookings first because of foreign key constraints
  // Issued tickets will be deleted via ON DELETE CASCADE on bookings.id
  await query(`DELETE FROM ${t('bookings', tenantId)} WHERE trip_id = $1`, [id]);
  await query(`DELETE FROM ${t('trips', tenantId)} WHERE id = $1`, [id]);
  await logAudit("delete", "trip", id, { id }, tenantId);
  return true;
}

export async function updateTripData(id: string, data: any, tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const result = await query(
    `UPDATE ${t('trips', tenantId)} 
     SET departure_date = COALESCE($1, departure_date),
         departure_time = COALESCE($2, departure_time),
         vessel_id = COALESCE($3, vessel_id),
         vessel_name = COALESCE($4, vessel_name),
         status = COALESCE($5, status),
         capacity = COALESCE($6, capacity)
     WHERE id = $7
     RETURNING *`,
    [
      data.departureDate,
      data.departureTime,
      data.vesselId,
      data.vesselName,
      data.status,
      data.capacity,
      id
    ]
  );
  await logAudit("update", "trip", id, data, tenantId);
  return mapTripRow(result.rows[0]);
}

export async function getTicketsData(tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const result = await query(
    `WITH ticket_counts AS (
       SELECT booking_id, ticket_type_id, COUNT(*) as qty
       FROM ${t('issued_tickets', tenantId)}
       GROUP BY booking_id, ticket_type_id
     )
     SELECT b.id, b.booking_number, b.total_amount, b.created_at,
            r.origin, r.destination,
            STRING_AGG(p.name || ' (' || tc.qty || ')', ', ') as passengers
     FROM ${t('bookings', tenantId)} b
     JOIN ticket_counts tc ON b.id = tc.booking_id
     JOIN ${t('products', tenantId)} p ON tc.ticket_type_id = p.id
     LEFT JOIN ${t('trips', tenantId)} t ON b.trip_id = t.id
     LEFT JOIN ${t('schedules', tenantId)} s ON t.schedule_id = s.id
     LEFT JOIN ${t('routes', tenantId)} r ON s.route_id = r.id
     GROUP BY b.id, b.booking_number, b.total_amount, b.created_at, r.origin, r.destination
     ORDER BY b.created_at DESC`,
    []
  );
  return result.rows;
}

export async function updateTicketData(id: string, data: any, tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const result = await query(
    `UPDATE ${t('issued_tickets', tenantId)} 
     SET vehicle_reg = COALESCE($2, vehicle_reg),
         status = COALESCE($3, status),
         ticket_type_id = COALESCE($4, ticket_type_id)
     WHERE id = $1
     RETURNING *`,
    [id, data.vehicleReg, data.status, data.ticketTypeId]
  );
  await logAudit("update", "ticket", id, data, tenantId);
  return result.rows[0];
}

export async function deleteTicketData(id: string, tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  await query(`DELETE FROM ${t('issued_tickets', tenantId)} WHERE id = $1`, [id]);
  await logAudit("delete", "ticket", id, { id }, tenantId);
  return true;
}

export async function getTicketById(id: string, tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const result = await query(
    `SELECT it.*, b.booking_number, b.customer_name, b.total_amount, b.payment_status,
            p.name as ticket_type_name, p.selling_price,
            t.vessel_name, t.departure_date, t.departure_time,
            r.origin, r.destination
     FROM ${t('issued_tickets', tenantId)} it
     JOIN ${t('bookings', tenantId)} b ON it.booking_id = b.id
     JOIN ${t('products', tenantId)} p ON it.ticket_type_id = p.id
     LEFT JOIN ${t('trips', tenantId)} t ON b.trip_id = t.id
     LEFT JOIN ${t('schedules', tenantId)} s ON t.schedule_id = s.id
     LEFT JOIN ${t('routes', tenantId)} r ON s.route_id = r.id
     WHERE it.id = $1 LIMIT 1`,
    [id]
  );

  if (result.rows.length === 0) return null;
  return result.rows[0];
}

export async function getBookingById(id: string, tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  
  // 1. Fetch the booking and trip details
  const bookingResult = await query(
    `SELECT b.*, t.vessel_name, t.departure_date, t.departure_time,
            r.origin, r.destination
     FROM ${t('bookings', tenantId)} b
     LEFT JOIN ${t('trips', tenantId)} t ON b.trip_id = t.id
     LEFT JOIN ${t('schedules', tenantId)} s ON t.schedule_id = s.id
     LEFT JOIN ${t('routes', tenantId)} r ON s.route_id = r.id
     WHERE b.id = $1 LIMIT 1`,
    [id]
  );

  if (bookingResult.rows.length === 0) return null;

  const booking = bookingResult.rows[0];

  // 2. Fetch all tickets in this booking
  const ticketsResult = await query(
    `SELECT it.*, p.name as ticket_type_name, p.selling_price
     FROM ${t('issued_tickets', tenantId)} it
     JOIN ${t('products', tenantId)} p ON it.ticket_type_id = p.id
     WHERE it.booking_id = $1`,
    [id]
  );

  return {
    ...booking,
    tickets: ticketsResult.rows
  };
}

export async function validateTicketData(input: string, scannerId: string, tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  
  let ticketNumber = input.trim().toUpperCase();
  // If input is a full QR code string: TICKET:NUM:SIGNATURE
  if (input.startsWith('TICKET:')) {
    const parts = input.split(':');
    if (parts.length >= 2) {
      ticketNumber = parts[1];
    }
  }

  console.log(`[validateTicketData] Validating ticket: ${ticketNumber} (original input: ${input})`);

  const result = await query(
    `SELECT it.*, b.booking_number, b.customer_name, 
            t.vessel_name, t.status as trip_status,
            r.origin, r.destination
     FROM ${t('issued_tickets', tenantId)} it
     JOIN ${t('bookings', tenantId)} b ON it.booking_id = b.id
     LEFT JOIN ${t('trips', tenantId)} t ON b.trip_id = t.id
     LEFT JOIN ${t('schedules', tenantId)} s ON t.schedule_id = s.id
     LEFT JOIN ${t('routes', tenantId)} r ON s.route_id = r.id
     WHERE (it.ticket_number = $1 OR b.booking_number = $1)
     ORDER BY it.status ASC, it.created_at ASC;`,
    [ticketNumber]
  );

  if (result.rows.length === 0) {
    throw new Error(`Ticket ID "${ticketNumber}" is not available.`);
  }

  // Find the first valid ticket, or use the first used one if all are used
  const ticket = result.rows.find(r => r.status === 'valid') || result.rows[0];

  if (ticket.status === 'used') {
    const time = new Date(ticket.scanned_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    const date = new Date(ticket.scanned_at).toLocaleDateString('en-GB');
    throw new Error(`DUPLICATE SCAN: This ticket was already used on ${date} at ${time}.`);
  }
  
  if (ticket.status !== 'valid') {
    throw new Error(`SECURITY ALERT: Ticket status is "${ticket.status.toUpperCase()}". Boarding denied.`);
  }

  await query(
    `UPDATE ${t('issued_tickets', tenantId)} 
     SET status = 'used', scanned_at = now(), scanned_by = $2 
     WHERE id = $1;`,
    [ticket.id, scannerId]
  );

  await logAudit("validate", "ticket", ticket.id, { 
    ticketNumber, 
    scannerId,
    customer: ticket.customer_name 
  }, tenantId);
  return { ...ticket, status: 'used' };
}

export async function createBookingData(data: any, tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const id = randomUUID();
  const bookingNumber = `BK-${Date.now().toString().slice(-8)}-${randomUUID().slice(0, 6).toUpperCase()}`;
  
  await query("BEGIN");
  try {
    // 1. Resolve Tickets/Passengers and Calculate Total Amount
    const ticketList = data.passengers || data.tickets || [];
    if (!Array.isArray(ticketList) || ticketList.length === 0) {
      throw new Error("No passengers or tickets provided.");
    }

    // Fetch prices for all ticket types in this booking
    const typeIds = ticketList.map((t: any) => t.typeId);
    const productsResult = await query(`SELECT id, selling_price FROM ${t('products', tenantId)} WHERE id = ANY($1)`, [typeIds]);
    const productMap = new Map(productsResult.rows.map((p: any) => [p.id, Number(p.selling_price)]));

    const calculatedTotal = ticketList.reduce((sum, t) => sum + (productMap.get(t.typeId) || 0), 0);
    const totalAmount = Number(data.totalAmount || calculatedTotal || 0);
    console.log(`[createBookingData] Calculated totalAmount: ${totalAmount} for ${ticketList.length} tickets`);

    // 2. Capacity Check
    if (data.tripId) {
      const tripRes = await query(`SELECT booked_count, capacity FROM ${t('trips', tenantId)} WHERE id = $1 FOR UPDATE`, [data.tripId]);
      const trip = tripRes.rows[0];
      if (trip && trip.booked_count + ticketList.length > trip.capacity) {
        throw new Error("Vessel capacity reached for this trip.");
      }
      await query(`UPDATE ${t('trips', tenantId)} SET booked_count = booked_count + $1 WHERE id = $2`, [ticketList.length, data.tripId]);
    }

    // 3. Insert Booking
    await query(
      `INSERT INTO ${t('bookings', tenantId)} (id, booking_number, customer_id, customer_name, trip_id, total_amount, payment_status, booking_status, payment_type)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [id, bookingNumber, data.customerId || null, data.customerName || data.customer || 'Guest', data.tripId, totalAmount, data.paymentStatus || 'paid', 'confirmed', data.paymentType || 'cash']
    );

    // 4. Issue Tickets
    for (const tItem of ticketList) {
      const ticketId = randomUUID();
      const ticketNumber = `TKT-${randomUUID().slice(0, 8).toUpperCase()}`;
      const signature = generateSignature();
      await query(
        `INSERT INTO ${t('issued_tickets', tenantId)} (id, booking_id, ticket_number, ticket_type_id, passenger_name, vehicle_reg, qr_code)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [ticketId, id, ticketNumber, tItem.typeId, tItem.name || tItem.passengerName, tItem.vehicleReg || null, `TICKET:${ticketNumber}:${signature}`]
      );
    }

    // 5. Record Payment
    const paymentId = randomUUID();
    await query(
      `INSERT INTO ${t('payments', tenantId)} (id, booking_id, amount, method, reference)
       VALUES ($1, $2, $3, $4, $5)`,
      [paymentId, id, totalAmount, data.paymentType || 'cash', data.paymentRef || null]
    );

    await query("COMMIT");
    await logAudit("create", "booking", id, { bookingNumber, tripId: data.tripId }, tenantId);
    
    return { id, bookingNumber };
  } catch (e) {
    await query("ROLLBACK");
    throw e;
  }
}

function mapTripRow(row: any): Trip & { origin?: string; destination?: string; scheduledTime?: string; route_name?: string } {
  return {
    id: String(row.id),
    scheduleId: String(row.schedule_id),
    vesselName: String(row.vessel_name),
    departureDate: String(row.departure_date),
    departureTime: String(row.departure_time),
    status: row.status as any,
    capacity: Number(row.capacity),
    bookedCount: Number(row.booked_count),
    tenantId: String(row.tenant_id),
    routeId: row.route_id ? String(row.route_id) : undefined,
    routeName: row.route_name || undefined,
    origin: row.origin,
    destination: row.destination,
    scheduledTime: row.scheduled_time,
    route_name: row.route_name || (row.origin && row.destination ? `${row.origin} to ${row.destination}` : (row.vessel_name || 'Standard Route'))
  };
}

export async function getStockMovementsData(tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const result = await query(`SELECT * FROM ${t('stock_movements', tenantId)} ORDER BY moved_at DESC;`, []);
  return result.rows.map(mapMovementRow);
}

export async function createStockMovementData(data: any) {
  const id = randomUUID();
  const movedAt = data.movedAt || new Date().toISOString();
  const tenantId = data.tenantId || 'ferry';

  const result = await query(
    `INSERT INTO ${t('stock_movements', tenantId)} (id, product_id, sku, product_name, movement_type, qty, reference, recorded_by, notes, moved_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING *;`,
    [id, data.productId || null, data.sku || '', data.productName || '', data.type || 'RECEIPT', data.qty || 0, data.reference || '', data.recordedBy || 'System', data.notes || null, movedAt]
  );

  await logAudit("create", "stock_movement", id, data, tenantId);
  return mapMovementRow(result.rows[0]);
}

export async function updateStockMovementData(data: any) {
  const tenantId = data.tenantId || 'ferry';
  const result = await query(
    `UPDATE ${t('stock_movements', tenantId)} 
     SET sku = $2, product_name = $3, movement_type = $4, qty = $5, reference = $6, recorded_by = $7, notes = $8, moved_at = $9
     WHERE id = $1
     RETURNING *;`,
    [data.id, data.sku || '', data.productName || '', data.type || 'RECEIPT', data.qty || 0, data.reference || '', data.recordedBy || 'System', data.notes || null, data.date]
  );

  await logAudit("update", "stock_movement", data.id, data, tenantId);
  return mapMovementRow(result.rows[0]);
}

export async function deleteStockMovementData(id: string, tenantId: string = 'ferry') {
  await query(`DELETE FROM ${t('stock_movements', tenantId)} WHERE id = $1;`, [id]);
  await logAudit("delete", "stock_movement", id, undefined, tenantId);
}

export async function getCategoriesData(tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const result = await query(
    `SELECT c.*, 
            (SELECT COUNT(*) FROM ${t('products', tenantId)} p WHERE p.category_id = c.id) as product_count,
            (SELECT COALESCE(SUM(qty_on_hand), 0) FROM ${t('products', tenantId)} p WHERE p.category_id = c.id) as total_stock_volume
     FROM ${t('categories', tenantId)} c 
     ORDER BY c.name ASC;`,
    []
  );
  return result.rows.map(mapCategoryRow);
}

export async function createCategoryData(data: any) {
  const id = data.id || toCategoryId(data.name);
  const tenantId = data.tenantId || 'ferry';
  const result = await query(
    `INSERT INTO ${t('categories', tenantId)} (id, name, code, description, color, is_active, parent_id, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, now())
     RETURNING *;`,
    [id, data.name, data.code || slugify(data.name).toUpperCase(), data.description || '', data.color || '#3b82f6', data.isActive ?? true, data.parentId || null]
  );
  await logAudit("create", "category", id, data, tenantId);
  return result.rows[0];
}

export async function updateCategoryData(data: any) {
  const tenantId = data.tenantId || 'ferry';
  const result = await query(
    `UPDATE ${t('categories', tenantId)} 
     SET name = $2, code = $3, description = $4, color = $5, is_active = $6, parent_id = $7
     WHERE id = $1
     RETURNING *;`,
    [data.id, data.name, data.code, data.description || '', data.color || '#3b82f6', data.isActive ?? true, data.parentId || null]
  );
  await logAudit("update", "category", data.id, data, tenantId);
  return result.rows[0];
}

export async function deleteCategoryData(id: string, tenantId: string = 'ferry') {
  await query(`DELETE FROM ${t('categories', tenantId)} WHERE id = $1;`, [id]);
  await logAudit("delete", "category", id, undefined, tenantId);
}

export async function getSuppliersData(tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const result = await query(`SELECT * FROM ${t('suppliers', tenantId)} ORDER BY name ASC;`, []);
  return result.rows.map(mapSupplierRow);
}

export async function createSupplierData(data: any) {
  const id = randomUUID();
  const tenantId = data.tenantId || 'ferry';
  const result = await query(
    `INSERT INTO ${t('suppliers', tenantId)} (id, name, contact_person, phone, email, address, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, now(), now())
     RETURNING *;`,
    [id, data.name, data.contactPerson || '', data.phone || '', data.email || '', data.address || '']
  );
  await logAudit("create", "supplier", id, data, tenantId);
  return mapSupplierRow(result.rows[0]);
}

export async function updateSupplierData(data: any) {
  const tenantId = data.tenantId || 'ferry';
  const result = await query(
    `UPDATE ${t('suppliers', tenantId)} 
     SET name = $2, contact_person = $3, phone = $4, email = $5, address = $6, updated_at = now()
     WHERE id = $1
     RETURNING *;`,
    [data.id, data.name, data.contactPerson || '', data.phone || '', data.email || '', data.address || '']
  );
  await logAudit("update", "supplier", data.id, data, tenantId);
  return mapSupplierRow(result.rows[0]);
}

export async function deleteSupplierData(id: string, tenantId: string = 'ferry') {
  await query(`DELETE FROM ${t('suppliers', tenantId)} WHERE id = $1;`, [id]);
  await logAudit("delete", "supplier", id, undefined, tenantId);
}

export async function getPurchasesData(tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const result = await query(`SELECT * FROM ${t('purchases', tenantId)} ORDER BY received_at DESC;`, []);
  return result.rows.map(mapPurchaseRow);
}

export async function createPurchaseData(data: any) {
  const id = randomUUID();
  const receivedAt = data.receivedAt || new Date().toISOString();
  const purchaseNumber = `PO-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
  const tenantId = data.tenantId || 'ferry';

  const result = await query(
    `INSERT INTO ${t('purchases', tenantId)} (id, purchase_number, supplier_id, supplier_name, product_id, product_name, quantity, unit_cost, total_amount, recorded_by, received_at, status, reference, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
     RETURNING *;`,
    [
      id,
      purchaseNumber,
      data.supplierId,
      data.supplierName,
      data.productId,
      data.productName,
      data.quantity,
      data.unitCost,
      data.totalAmount,
      data.recordedBy || 'System',
      receivedAt,
      data.status || 'completed',
      data.reference || '',
      data.notes || null
    ]
  );

  // Auto-sync stock
  if (data.productId && data.quantity > 0) {
    await query(
      `UPDATE ${t('products', tenantId)} SET qty_on_hand = qty_on_hand + $2, updated_at = now() WHERE id = $1;`,
      [data.productId, data.quantity]
    );
    
    // Log movement
    await createStockMovementData({
      productId: data.productId,
      sku: data.sku || '',
      productName: data.productName,
      type: 'RECEIPT',
      qty: data.quantity,
      reference: purchaseNumber,
      recordedBy: data.recordedBy || 'System',
      movedAt: receivedAt
    });
  }

  await logAudit("create", "purchase", id, data, tenantId);
  return mapPurchaseRow(result.rows[0]);
}

export async function deletePurchaseData(id: string, tenantId: string = 'ferry') {
  // Option: Reverse stock on delete?
  const purchase = await query(`SELECT * FROM ${t('purchases', tenantId)} WHERE id = $1`, [id]);
  if (purchase.rows[0]) {
    const p = purchase.rows[0];
    await query(`UPDATE ${t('products', tenantId)} SET qty_on_hand = qty_on_hand - $2 WHERE id = $1`, [p.product_id, p.quantity]);
  }
  
  await query(`DELETE FROM ${t('purchases', tenantId)} WHERE id = $1;`, [id]);
  await logAudit("delete", "purchase", id, undefined, tenantId);
}

export async function getCustomersData(tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const result = await query(`
    SELECT c.*, 
           (SELECT COUNT(*) FROM ${t('sales', tenantId)} s WHERE s.customer = c.name) as total_orders,
           (SELECT COALESCE(SUM(total), 0) FROM ${t('sales', tenantId)} s WHERE s.customer = c.name) as total_spent,
           (SELECT MAX(sold_at) FROM ${t('sales', tenantId)} s WHERE s.customer = c.name) as last_order_at
    FROM ${t('customers', tenantId)} c
    ORDER BY total_orders DESC;
  `, []);
  return result.rows.map(mapCustomerRow);
}

export async function createCustomerData(data: any) {
  const id = randomUUID();
  const tenantId = data.tenantId || 'ferry';
  const result = await query(
    `INSERT INTO ${t('customers', tenantId)} (id, name, phone, email, address, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, now(), now())
     RETURNING *;`,
    [id, data.name, data.phone || '', data.email || '', data.address || '']
  );
  await logAudit("create", "customer", id, data, tenantId);
  return mapCustomerRow(result.rows[0]);
}

export async function updateCustomerData(data: any) {
  const tenantId = data.tenantId || 'ferry';
  const result = await query(
    `UPDATE ${t('customers', tenantId)} 
     SET name = $2, phone = $3, email = $4, address = $5, updated_at = now()
     WHERE id = $1
     RETURNING *;`,
    [data.id, data.name, data.phone || '', data.email || '', data.address || '']
  );
  await logAudit("update", "customer", data.id, data, tenantId);
  return mapCustomerRow(result.rows[0]);
}

export async function deleteCustomerData(id: string, tenantId: string = 'ferry') {
  await query(`DELETE FROM ${t('customers', tenantId)} WHERE id = $1;`, [id]);
  await logAudit("delete", "customer", id, undefined, tenantId);
}

export async function getOutletsData(tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const result = await query(`SELECT * FROM ${t('outlets', tenantId)} ORDER BY name ASC;`, []);
  return result.rows.map(mapOutletRow);
}

export async function getVesselsData(tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const result = await query(`SELECT * FROM ${t('vessels', tenantId)} ORDER BY name ASC`, []);
  return result.rows.map(mapVesselRecord);
}

export async function createVesselData(data: any) {
  const id = randomUUID();
  const tenantId = data.tenantId || 'ferry';
  const result = await query(
    `INSERT INTO ${t('vessels', tenantId)} (id, name, capacity, vehicle_capacity)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [id, data.name, data.capacity, data.vehicleCapacity || 0]
  );
  await logAudit("create", "vessel", id, data, tenantId);
  return mapVesselRecord(result.rows[0]);
}

export async function deleteVesselData(id: string, tenantId: string = 'ferry') {
  await query(`DELETE FROM ${t('vessels', tenantId)} WHERE id = $1;`, [id]);
  await logAudit("delete", "vessel", id, undefined, tenantId);
}

export async function createOutletData(data: any) {
  const id = randomUUID();
  const tenantId = data.tenantId || 'ferry';
  const code = data.code || (data.name ? data.name.substring(0, 3).toUpperCase() + '-' + Math.floor(1000 + Math.random() * 9000) : randomUUID().substring(0, 8).toUpperCase());
  const result = await query(
    `INSERT INTO ${t('outlets', tenantId)} (id, name, code, address, is_active, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, now(), now())
     RETURNING *;`,
    [id, data.name, code, data.address || '', data.isActive ?? true]
  );
  await logAudit("create", "outlet", id, { ...data, code }, tenantId);
  return mapOutletRow(result.rows[0]);
}

export async function updateOutletData(data: any) {
  const tenantId = data.tenantId || 'ferry';
  const existing = await query(`SELECT code FROM ${t('outlets', tenantId)} WHERE id = $1`, [data.id]);
  const code = data.code || (existing.rows[0]?.code) || (data.name ? data.name.substring(0, 3).toUpperCase() : 'OUTLET');

  const result = await query(
    `UPDATE ${t('outlets', tenantId)} 
     SET name = $2, code = $3, address = $4, is_active = $5, updated_at = now()
     WHERE id = $1
     RETURNING *;`,
    [data.id, data.name, code, data.address || '', data.isActive ?? true]
  );
  await logAudit("update", "outlet", data.id, { ...data, code }, tenantId);
  return mapOutletRow(result.rows[0]);
}

export async function deleteOutletData(id: string, tenantId: string = 'ferry') {
  await query(`DELETE FROM ${t('outlets', tenantId)} WHERE id = $1;`, [id]);
  await logAudit("delete", "outlet", id, undefined, tenantId);
}

export async function getUserProfileData(userId: string) {
  await ensureDatabaseSetup();
  
  // 1. Search across all tenant user tables to find the user and their tenant context
  const userBase = await query(`
    SELECT id, tenant_id as tid FROM ferry_app_users WHERE id = $1
    UNION ALL
    SELECT id, tenant_id as tid FROM tacugama_app_users WHERE id = $1
    LIMIT 1
  `, [userId]);

  if (userBase.rows.length === 0) return null;
  const tid = userBase.rows[0].tid;

  // 2. Fetch full user details from the correct tenant silo
  const result = await query(
    `SELECT u.*, o.name as outlet_name, r.permissions,
       (SELECT COUNT(*) FROM ${t('sales', tid)} s WHERE s.staff_id = u.id AND s.status = 'completed') as sales_count,
       (SELECT SUM(total) FROM ${t('sales', tid)} s WHERE s.staff_id = u.id AND s.status = 'completed') as sales_amount
     FROM ${t('app_users', tid)} u 
     LEFT JOIN ${t('outlets', tid)} o ON u.outlet_id = o.id 
     LEFT JOIN ${t('roles', tid)} r ON u.role = r.name
     WHERE u.id = $1 LIMIT 1;`,
    [userId]
  );
  if (result.rows.length === 0) return null;
  return { ...mapUserRow(result.rows[0]), tenantId: tid };
}

export async function getUsersData(tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const result = await query(
    `SELECT u.*, o.name as outlet_name, r.permissions,
       (SELECT COUNT(*) FROM ${t('sales', tenantId)} s WHERE s.staff_id = u.id AND s.status = 'completed') as sales_count,
       (SELECT SUM(total) FROM ${t('sales', tenantId)} s WHERE s.staff_id = u.id AND s.status = 'completed') as sales_amount
     FROM ${t('app_users', tenantId)} u 
     LEFT JOIN ${t('outlets', tenantId)} o ON u.outlet_id = o.id 
     LEFT JOIN ${t('roles', tenantId)} r ON u.role = r.name
     ORDER BY u.name ASC;`,
    []
  );
  return result.rows.map(mapUserRow);
}

export async function createUserData(data: any) {
  const id = randomUUID();
  const password = data.password || generatePassword();
  const hash = hashPassword(password);
  const tenantId = data.tenantId || 'ferry';

  const result = await query(
    `INSERT INTO ${t('app_users', tenantId)} (id, username, email, name, role, initials, is_active, password_hash, outlet_id, can_approve, tenant_id, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, now(), now())
     RETURNING *;`,
    [id, data.username || data.email, data.email || null, data.name, data.role, getInitials(data.name), data.isActive ?? true, hash, data.outletId || null, data.canApprove ?? false, tenantId]
  );

  await sendNewUserEmail(data.email, data.name, password, data.role);
  await logAudit("create", "user", id, data, tenantId);
  return mapUserRow(result.rows[0]);
}

export async function updateUserData(data: any) {
  const params: any[] = [
    data.id,                              // $1
    data.username || data.email,          // $2
    data.email || null,                   // $3
    data.name,                            // $4
    data.role,                            // $5
    getInitials(data.name),               // $6
    data.isActive ?? true,               // $7
    data.outletId || null,               // $8
    data.canApprove ?? false,            // $9
  ];
  let sql = `UPDATE app_users 
     SET username = $2, email = $3, name = $4, role = $5, 
         initials = $6, is_active = $7, outlet_id = $8, 
         can_approve = $9, updated_at = now()`;

  if (data.password) {
    params.push(hashPassword(data.password)); // $10
    sql += `, password_hash = $10`;
  }

  sql += ` WHERE id = $1 RETURNING *;`;
  const tenantId = data.tenantId || 'ferry';
  const result = await query(sql.replace('UPDATE app_users', `UPDATE ${t('app_users', tenantId)}`), params);
  await logAudit("update", "user", data.id, data, tenantId);
  return mapUserRow(result.rows[0]);
}


export async function deleteUserData(id: string) {
  // We need to find which tenant this user belongs to first
  const userBase = await query(`
    SELECT 'ferry' as tid FROM ferry_app_users WHERE id = $1
    UNION ALL
    SELECT 'tacugama' as tid FROM tacugama_app_users WHERE id = $1
    LIMIT 1
  `, [id]);

  if (userBase.rows.length === 0) return;
  const tid = userBase.rows[0].tid;

  await query(`DELETE FROM ${t('app_users', tid)} WHERE id = $1;`, [id]);
  await logAudit("delete", "user", id, undefined, tid);
}


export async function getRolesData(tenantId: string = 'ferry') {
  const result = await query(`SELECT * FROM ${t('roles', tenantId)} ORDER BY name ASC;`, []);
  return result.rows;
}

export async function createRoleData(data: any) {
  const id = randomUUID();
  const tid = data.tenantId || 'ferry';
  const result = await query(
    `INSERT INTO ${t('roles', tid)} (id, name, description, permissions, created_at, updated_at)
     VALUES ($1, $2, $3, $4, now(), now())
     RETURNING *;`,
    [id, data.name, data.description || '', data.permissions || []]
  );
  await logAudit("create", "role", id, data, tid);
  return result.rows[0];
}

export async function updateRoleData(data: any) {
  const tid = data.tenantId || 'ferry';
  const result = await query(
    `UPDATE ${t('roles', tid)} 
     SET name = $2, description = $3, permissions = $4, updated_at = now()
     WHERE id = $1
     RETURNING *;`,
    [data.id, data.name, data.description || '', data.permissions || []]
  );
  await logAudit("update", "role", data.id, data, tid);
  return result.rows[0];
}

export async function deleteRoleData(id: string, tenantId: string = 'ferry') {
  await query(`DELETE FROM ${t('roles', tenantId)} WHERE id = $1;`, [id]);
  await logAudit("delete", "role", id, undefined, tenantId);
}

export async function getDashboardSummaryData(user?: AppUser | SessionUser, tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const isSuperAdmin = !user || user.role === 'super_admin';
  
  // Base parameters
  const params: any[] = [tenantId];
  let tenantFilter = `tenant_id = $1`;
  let salesFilter = '';
  let productsFilter = '';

  if (!isSuperAdmin) {
    if (user?.outletId) {
      salesFilter = ` AND outlet_id = $1`;
      productsFilter = ` AND outlet_id = $1`;
      params.push(user.outletId);
    } else if (user?.id) {
      salesFilter = ` AND staff_id = $1`;
      params.push(user.id);
    }
  }

    try {
    console.log("[getDashboardSummaryData] Executing main metrics queries...");
    const salesParams = salesFilter ? [params[1]] : [];
    const productsParams = productsFilter ? [params[1]] : [];
    const [salesResult, productsResult, customersResult, suppliersResult, staffResult, outletsResult] = await Promise.all([
      query(`SELECT SUM(total) as total_sales, SUM(profit) as total_profit, COUNT(*) as count FROM ${t('sales', tenantId)} WHERE status = 'completed' ${salesFilter};`, salesParams),
      query(`SELECT COUNT(*) as count, SUM(qty_on_hand) as total_qty, SUM(qty_on_hand * unit_cost) as stock_value, SUM(CASE WHEN qty_on_hand <= reorder_point THEN 1 ELSE 0 END) as low_stock FROM ${t('products', tenantId)} WHERE 1=1 ${productsFilter};`, productsParams),
      query(`SELECT COUNT(*) as count FROM ${t('customers', tenantId)};`, []),
      query(`SELECT COUNT(*) as count FROM ${t('suppliers', tenantId)};`, []),
      query(`SELECT COUNT(*) as count FROM ${t('app_users', tenantId)} WHERE is_active = true;`, []),
      query(`SELECT COUNT(*) as count FROM ${t('outlets', tenantId)} WHERE is_active = true;`, [])
    ]);
  
    console.log("[getDashboardSummaryData] Metrics queries completed.");
    const sales = salesResult.rows[0] || { total_sales: 0, total_profit: 0, count: 0 };
    const products = productsResult.rows[0] || { count: 0, total_qty: 0, stock_value: 0, low_stock: 0 };

    console.log("[getDashboardSummaryData] Executing recent sales query...");
    const recentSalesResult = await query(
      `SELECT id, sale_number, customer, total, sold_at, product_name 
       FROM ${t('sales', tenantId)} 
       WHERE status = 'completed' ${salesFilter}
       ORDER BY sold_at DESC LIMIT 10;`,
      salesParams
    );

    return {
      totalRevenue: Number(sales.total_sales || 0),
      totalTicketsSold: Number(sales.count || 0),
      totalRevenueMonth: Number(sales.total_sales || 0),
      totalTicketTypes: Number(products.count || 0),
      totalCapacity: Number(products.total_qty || 0),
      estimatedRevenueValue: Number(products.stock_value || 0),
      lowAvailabilityTickets: Number(products.low_stock || 0),
      
      // Legacy fields
      totalSalesMonth: Number(sales.total_sales || 0),
      totalSalesCount: Number(sales.count || 0),
      totalProfit: Number(sales.total_profit || 0),
      totalProducts: Number(products.count || 0),
      totalQty: Number(products.total_qty || 0),
      stockValue: Number(products.stock_value || 0),
      lowStockItems: Number(products.low_stock || 0),
      totalCustomers: Number(customersResult.rows[0]?.count || 0),
      totalSuppliers: Number(suppliersResult.rows[0]?.count || 0),
      totalStaff: Number(staffResult.rows[0]?.count || 0),
      totalOutlets: Number(outletsResult.rows[0]?.count || 0),
      recentSales: recentSalesResult.rows.map(r => ({
        id: r.id,
        saleNumber: r.sale_number,
        customer: r.customer,
        total: Number(r.total),
        soldAt: r.sold_at,
        productName: r.product_name
      })),
      salesByStaff: [],
      salesByOutlet: [],
      mostSellingProduct: "General Ticket"
    };
  } catch (error) {
    console.error("[getDashboardSummaryData Error]:", error);
    throw error;
  }
}

export async function getWeeklyMovementsData() {
  // Placeholder implementation for weekly trend
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return days.map(day => ({
    day,
    receipts: Math.floor(Math.random() * 20),
    sales: Math.floor(Math.random() * 50),
    adjustments: Math.floor(Math.random() * 5)
  }));
}

export async function getTicketingReportData(tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  console.log(`[getTicketingReportData] Loading for tenant: ${tenantId}`);
  
  try {
    // 1. Revenue by Route
    console.log("[getTicketingReportData] Querying tripRevenue...");
    const tripRevenue = await query(`
    SELECT r.origin || ' to ' || r.destination as route_name, SUM(s.total) as revenue, COUNT(s.id) as tickets_sold
    FROM ${t('sales', tenantId)} s
    JOIN ${t('bookings', tenantId)} b ON s.sale_number = b.booking_number
    JOIN ${t('trips', tenantId)} t ON b.trip_id = t.id
    JOIN ${t('schedules', tenantId)} sch ON t.schedule_id = sch.id
    JOIN ${t('routes', tenantId)} r ON sch.route_id = r.id
    GROUP BY r.origin, r.destination
    ORDER BY revenue DESC
  `, []);

  // 2. Revenue by Vessel
  const vesselRevenue = await query(`
    SELECT v.name, SUM(s.total) as revenue
    FROM ${t('sales', tenantId)} s
    JOIN ${t('bookings', tenantId)} b ON s.sale_number = b.booking_number
    JOIN ${t('trips', tenantId)} t ON b.trip_id = t.id
    JOIN ${t('vessels', tenantId)} v ON t.vessel_id = v.id
    GROUP BY v.name
    ORDER BY revenue DESC
  `, []);

  // 3. Occupancy Trends
    const occupancy = await query(`
    SELECT r.origin || ' to ' || r.destination as route_name, t.departure_time, t.booked_count, v.capacity
    FROM ${t('trips', tenantId)} t
    JOIN ${t('vessels', tenantId)} v ON t.vessel_id = v.id
    JOIN ${t('schedules', tenantId)} sch ON t.schedule_id = sch.id
    JOIN ${t('routes', tenantId)} r ON sch.route_id = r.id
    ORDER BY t.departure_time DESC
    LIMIT 10
  `, []);

    return {
      tripRevenue: tripRevenue.rows,
      vesselRevenue: vesselRevenue.rows,
      occupancy: occupancy.rows
    };
  } catch (error) {
    console.error("[getTicketingReportData] Error:", error);
    throw error;
  }
}

export async function getReportsData(user?: any, tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const isSuperAdmin = !user || user.role === 'super_admin';
  const outletFilter = !isSuperAdmin && user.outletId ? `AND s.outlet_id = $1` : '';
  const outletFilterSimple = !isSuperAdmin && user.outletId ? `AND outlet_id = $1` : '';
  const params = !isSuperAdmin && user.outletId ? [user.outletId] : [];

  try {
    console.log(`[getReportsData] Starting queries for tenant: ${tenantId}`);
    
    const outletsQuery = `SELECT o.name, COALESCE(SUM(s.total), 0) as amount, COUNT(s.id) as count 
       FROM ${t('outlets', tenantId)} o 
       LEFT JOIN ${t('sales', tenantId)} s ON o.id = s.outlet_id AND s.status = 'completed'
       WHERE 1=1 ${outletFilter}
       GROUP BY o.name ORDER BY amount DESC;`;
       
    const staffQuery = `SELECT sold_by as name, COALESCE(SUM(total), 0) as amount, COUNT(*) as count 
       FROM ${t('sales', tenantId)} 
       WHERE status = 'completed' ${outletFilterSimple}
       GROUP BY sold_by ORDER BY amount DESC;`;
       
    const productsQuery = `SELECT product_name as name, COALESCE(SUM(quantity), 0) as quantity, COALESCE(SUM(total), 0) as amount, COALESCE(SUM(profit), 0) as profit 
       FROM ${t('sales', tenantId)} 
       WHERE status = 'completed' ${outletFilterSimple}
       GROUP BY product_name ORDER BY amount DESC;`;
       
    const stockQuery = `SELECT 
        p.name, 
        p.sku as model, 
        p.selling_price as sales_price, 
        p.unit_cost as purchase_price, 
        p.qty_on_hand as stock,
        COALESCE((SELECT SUM(qty) FROM ${t('stock_movements', tenantId)} sm WHERE sm.product_id = p.id AND qty > 0), 0) as in_qty,
        COALESCE((SELECT SUM(ABS(qty)) FROM ${t('stock_movements', tenantId)} sm WHERE sm.product_id = p.id AND qty < 0), 0) as out_qty
      FROM ${t('products', tenantId)} p
      ORDER BY p.name ASC;`;
      
    const reconciliationQuery = `SELECT payment_type as method, COUNT(*) as count, SUM(total) as amount 
       FROM ${t('sales', tenantId)} 
       WHERE status = 'completed' ${outletFilterSimple}
       GROUP BY payment_type;`;

    console.log("[getReportsData] Executing queries...");
    const [outletsResult, staffResult, productsResult, stockReportResult, reconciliationResult] = await Promise.all([
      query(outletsQuery, params),
      query(staffQuery, params),
      query(productsQuery, params),
      query(stockQuery, []),
      query(reconciliationQuery, params)
    ]);
    console.log("[getReportsData] Queries completed successfully.");
    
    return {
      categoryMetrics: productsResult.rows.map(r => ({ name: r.name, value: Number(r.amount), count: Number(r.quantity) })),
      topProducts: productsResult.rows.slice(0, 5).map(r => ({ name: r.name, value: Number(r.amount), count: Number(r.quantity) })),
      salesByOutlet: outletsResult.rows.map(r => ({ ...r, amount: Number(r.amount), count: Number(r.count) })),
      salesByStaff: staffResult.rows.map(r => ({ ...r, amount: Number(r.amount), count: Number(r.count) })),
      productPerformance: productsResult.rows.map(r => ({ ...r, amount: Number(r.amount), quantity: Number(r.quantity), profit: Number(r.profit) })),
      stockReport: stockReportResult.rows.map(r => ({
        name: String(r.name),
        model: String(r.model),
        salesPrice: Number(r.sales_price),
        purchasePrice: Number(r.purchase_price),
        inQty: Number(r.in_qty),
        outQty: Number(r.out_qty),
        stock: Number(r.stock),
        stockSalePrice: Number(r.stock) * Number(r.sales_price),
        stockPurchasePrice: Number(r.stock) * Number(r.purchase_price)
      })),
      inventoryValue: 0,
      totalSales: 0,
      topMovingProducts: [],
      salesByDay: [],
      reconciliation: reconciliationResult.rows.map(r => ({
        method: String(r.method),
        count: Number(r.count),
        amount: Number(r.amount)
      }))
    };
  } catch (error) {
    console.error("[getReportsData] Error:", error);
    throw error;
  }
}





export async function getUserByEmailInternal(email: string): Promise<AppUser | null> {
  await ensureDatabaseSetup();
  // Search across all tenant user tables
  const userBase = await query(`
    SELECT *, 'ferry' as tid FROM ferry_app_users WHERE email = $1
    UNION ALL
    SELECT *, 'tacugama' as tid FROM tacugama_app_users WHERE email = $1
    LIMIT 1
  `, [email]);

  if (userBase.rows.length === 0) return null;
  const user = userBase.rows[0];
  const tid = user.tid;

  const result = await query(
    `SELECT u.*, o.name as outlet_name, r.permissions 
     FROM ${t('app_users', tid)} u 
     LEFT JOIN ${t('outlets', tid)} o ON u.outlet_id = o.id 
     LEFT JOIN ${t('roles', tid)} r ON u.role = r.name
     WHERE u.id = $1 LIMIT 1;`,
    [user.id]
  );
  return { ...mapUserRow(result.rows[0]), tenantId: tid };
}

export async function authenticateUser(email: string, password: string): Promise<(AppUser & { isNewUser?: boolean }) | null> {
  await ensureDatabaseSetup();
  const hash = hashPassword(password);
  
  // Search across all tenant user tables for the login credentials
  const userBase = await query(
    `SELECT *, 'ferry' as tid FROM ferry_app_users WHERE (username = $1 OR email = $1 OR name = $1) AND password_hash = $2 AND is_active = true
     UNION ALL
     SELECT *, 'tacugama' as tid FROM tacugama_app_users WHERE (username = $1 OR email = $1 OR name = $1) AND password_hash = $2 AND is_active = true
     LIMIT 1`,
    [email, hash]
  );

  if (userBase.rows.length === 0) return null;
  const user = userBase.rows[0];
  const tid = user.tid;

  const result = await query(
    `SELECT u.*, o.name as outlet_name, r.permissions 
     FROM ${t('app_users', tid)} u 
     LEFT JOIN ${t('outlets', tid)} o ON u.outlet_id = o.id 
     LEFT JOIN ${t('roles', tid)} r ON u.role = r.name
     WHERE u.id = $1 LIMIT 1;`,
    [user.id]
  );

  if (result.rows.length === 0) return null;
  
  const userFull = mapUserRow(result.rows[0]);
  
  const newTokenVersion = randomUUID();
  const updatedUser = { ...userFull, tokenVersion: newTokenVersion, tenantId: tid };
  
  // Track if this is a new user (first login)
  const isNewUser = !user.last_login;
  
  // Update last_login and token_version in the specific tenant table
  await query(
    `UPDATE ${t('app_users', tid)} SET token_version = $1, last_login = now() WHERE id = $2`, 
    [newTokenVersion, userFull.id]
  );
  
  await logAudit("login", "user", userFull.id, { email: userFull.email }, tid);
  return { ...updatedUser, isNewUser };
}



export async function purgeAndSeedDatabase() {
  const client = await db.connect();
  try {
    console.log("[DB] Resetting database...");
    const tenants = ['ferry', 'tacugama'];
    const isolatedTables = [
      'sales', 'products', 'customers', 'outlets', 'categories', 
      'suppliers', 'purchases', 'stock_movements', 'audit_logs',
      'vessels', 'routes', 'schedules', 'trips', 'bookings', 
      'issued_tickets', 'payments', 'visitor_entries', 'guest_profiles',
      'app_users', 'roles', 'system_settings', 'notifications'
    ];
    
    const globalTables: string[] = []; // No global data tables left

    // Drop tenant-specific tables
    for (const tid of tenants) {
      for (const table of isolatedTables) {
        await client.query(`DROP TABLE IF EXISTS ${tid}_${table} CASCADE;`);
      }
    }

    // Drop global tables
    for (const table of globalTables) {
      await client.query(`DROP TABLE IF EXISTS ${table} CASCADE;`);
    }

    bootstrapPromise = null; // Allow re-initialization
    console.log("[DB] Database reset successfully (including all tenant silos).");
  } finally {
    client.release();
  }
  
  return await ensureDatabaseSetup();
}


// ─── Tacugama VMS Service Methods ─────────────────────────────────

export async function getGuestProfilesData(tenantId: string = 'tacugama') {
  await ensureDatabaseSetup();
  const result = await query(
    `SELECT * FROM ${t('guest_profiles', tenantId)} ORDER BY name ASC`,
    []
  );
  return result.rows;
}

export async function upsertGuestProfileData(data: any, tenantId: string = 'tacugama') {
  await ensureDatabaseSetup();
  const id = data.id || randomUUID();
  const result = await query(
    `INSERT INTO ${t('guest_profiles', tenantId)} (id, name, phone, email, country, category, notes, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, now())
     ON CONFLICT (name, phone) DO UPDATE
     SET email = EXCLUDED.email,
         country = EXCLUDED.country,
         category = EXCLUDED.category,
         notes = EXCLUDED.notes,
         updated_at = now()
     RETURNING *`,
    [id, data.name, data.phone || null, data.email || null, data.country || 'Sierra Leone', data.category || 'Tourist', data.notes || null]
  );
  return result.rows[0];
}

export async function getVisitorEntriesData(tenantId: string = 'tacugama') {
  await ensureDatabaseSetup();
  const result = await query(
    `SELECT ve.*, gp.name as guest_name, s.sale_number
     FROM ${t('visitor_entries', tenantId)} ve
     JOIN ${t('guest_profiles', tenantId)} gp ON ve.guest_id = gp.id
     LEFT JOIN ${t('sales', tenantId)} s ON ve.sale_id = s.id
     ORDER BY ve.check_in_at DESC`,
    []
  );
  return result.rows;
}

export async function checkInVisitorData(data: any, staffName: string, tenantId: string = 'tacugama') {
  await ensureDatabaseSetup();
  const id = randomUUID();
  const result = await query(
    `INSERT INTO ${t('visitor_entries', tenantId)} (id, guest_id, sale_id, status, check_in_at, checked_in_by, group_size)
     VALUES ($1, $2, $3, 'checked_in', now(), $4, $5)
     RETURNING *`,
    [id, data.guestId, data.saleId || null, staffName, data.groupSize || 1]
  );
  await logAudit("check_in", "visitor", id, { guestId: data.guestId, staffName }, tenantId);
  return result.rows[0];
}

export async function checkOutVisitorData(id: string, staffName: string, tenantId: string = 'tacugama') {
  await ensureDatabaseSetup();
  const result = await query(
    `UPDATE ${t('visitor_entries', tenantId)} 
     SET status = 'checked_out', check_out_at = now(), checked_out_by = $2
     WHERE id = $1
     RETURNING *`,
    [id, staffName]
  );
  await logAudit("check_out", "visitor", id, { staffName }, tenantId);
  return result.rows[0];
}

export async function getVisitorStatsData(tenantId: string = 'tacugama') {
  await ensureDatabaseSetup();
  const inside = await query(
    `SELECT COALESCE(SUM(group_size), 0) as count 
     FROM ${t('visitor_entries', tenantId)} 
     WHERE status = 'checked_in'`,
    []
  );
  
  const todayCount = await query(
    `SELECT COALESCE(SUM(group_size), 0) as count 
     FROM ${t('visitor_entries', tenantId)} 
     WHERE check_in_at::date = now()::date`,
    []
  );

  return {
    currentlyInside: parseInt(inside.rows[0].count),
    totalToday: parseInt(todayCount.rows[0].count),
    capacityLimit: 100 
  };
}

