/**
 * Standalone Database Reset Script
 * ─────────────────────────────────
 * Drops ALL application tables and re-creates them from scratch.
 * Run via: npm run db:reset
 *
 * This script is self-contained — it does NOT import from lib/ modules
 * that use "server-only" (which crashes outside of Next.js).
 */

import { Pool } from "pg";
import { createHash } from "crypto";
import { readFileSync } from "fs";
import { resolve } from "path";

// ── Load .env manually (no dotenv dependency needed) ──────────────────────────
function loadEnv() {
  try {
    const envPath = resolve(__dirname, "..", ".env");
    const content = readFileSync(envPath, "utf-8");
    for (const line of content.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIndex = trimmed.indexOf("=");
      if (eqIndex === -1) continue;
      const key = trimmed.slice(0, eqIndex).trim();
      let value = trimmed.slice(eqIndex + 1).trim();
      // Strip surrounding quotes
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  } catch {
    // .env may not exist — that's fine if DATABASE_URL is already set
  }
}

loadEnv();

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("❌ DATABASE_URL is not set. Check your .env file.");
  process.exit(1);
}

const pool = new Pool({ connectionString: DATABASE_URL });

// ── Tables in FK-safe drop order ──────────────────────────────────────────────
const ALL_TABLES = [
  "payments",
  "issued_tickets",
  "bookings",
  "trips",
  "schedules",
  "purchases",
  "sales",
  "stock_movements",
  "products",
  "categories",
  "customers",
  "suppliers",
  "notifications",
  "audit_logs",
  "system_settings",
  "app_users",
  "outlets",
  "vessels",
  "routes",
  "roles",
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

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  const client = await pool.connect();

  console.log("");
  console.log("╔══════════════════════════════════════════════════════╗");
  console.log("║         🗄️  DATABASE RESET — TICKETING SYSTEM       ║");
  console.log("╚══════════════════════════════════════════════════════╝");
  console.log("");

  try {
    // ── Phase 1: Drop all tables ────────────────────────────────────────────
    console.log("⏳ Phase 1/3 — Dropping all tables...");
    for (const table of ALL_TABLES) {
      await client.query(`DROP TABLE IF EXISTS "${table}" CASCADE`);
      console.log(`   ✓ Dropped: ${table}`);
    }
    console.log("   ✅ All tables dropped.\n");

    // ── Phase 2: Recreate schema ────────────────────────────────────────────
    console.log("⏳ Phase 2/3 — Recreating schema...");

    await client.query(`
      CREATE TABLE IF NOT EXISTS app_users (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE,
        name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'sales_staff',
        initials TEXT NOT NULL,
        is_active BOOLEAN NOT NULL DEFAULT true,
        password_hash TEXT NOT NULL,
        outlet_id TEXT,
        tenant_id TEXT NOT NULL DEFAULT 'ferry',
        can_approve BOOLEAN NOT NULL DEFAULT false,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS roles (
        id TEXT PRIMARY KEY,
        name TEXT UNIQUE NOT NULL,
        description TEXT,
        permissions TEXT[] DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      );
    `);
    console.log("   ✓ app_users, roles");

    await client.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        id TEXT PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        performed_by TEXT NOT NULL,
        details JSONB,
        ip_address TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS outlets (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        code TEXT NOT NULL,
        address TEXT NOT NULL DEFAULT '',
        is_active BOOLEAN NOT NULL DEFAULT true,
        tenant_id TEXT NOT NULL DEFAULT 'ferry',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        UNIQUE(tenant_id, code),
        UNIQUE(tenant_id, name)
      );
    `);
    console.log("   ✓ system_settings, audit_logs, outlets");

    await client.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        parent_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
        name TEXT UNIQUE NOT NULL,
        code TEXT UNIQUE NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        color TEXT NOT NULL DEFAULT '#3b82f6',
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
    console.log("   ✓ categories");

    await client.query(`
      CREATE TABLE IF NOT EXISTS suppliers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        contact_person TEXT,
        phone TEXT,
        email TEXT,
        address TEXT,
        tenant_id TEXT NOT NULL DEFAULT 'ferry',
        created_at TIMESTAMPTZ DEFAULT now(),
        updated_at TIMESTAMPTZ DEFAULT now()
      );
    `);
    console.log("   ✓ suppliers");

    await client.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        type TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'unread',
        user_id TEXT,
        created_at TIMESTAMPTZ DEFAULT now()
      );
    `);
    console.log("   ✓ notifications");

    await client.query(`
      CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL DEFAULT '',
        address TEXT NOT NULL DEFAULT '',
        tenant_id TEXT NOT NULL DEFAULT 'ferry',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        UNIQUE(tenant_id, name)
      );
    `);
    console.log("   ✓ customers");

    await client.query(`
      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        sku TEXT NOT NULL,
        name TEXT NOT NULL,
        category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
        category_name TEXT NOT NULL,
        unit TEXT NOT NULL,
        qty_on_hand INTEGER NOT NULL DEFAULT 0,
        reorder_point INTEGER NOT NULL DEFAULT 0,
        unit_cost NUMERIC(14, 2) NOT NULL DEFAULT 0,
        selling_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
        profit_per_unit NUMERIC(14, 2) NOT NULL DEFAULT 0,
        currency TEXT NOT NULL DEFAULT 'SLL',
        status TEXT NOT NULL DEFAULT 'in_stock',
        location_id TEXT,
        outlet_id TEXT REFERENCES outlets(id) ON DELETE SET NULL,
        supplier_id TEXT REFERENCES suppliers(id) ON DELETE SET NULL,
        supplier_price NUMERIC(14, 2) DEFAULT 0,
        tenant_id TEXT NOT NULL DEFAULT 'ferry',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        UNIQUE(tenant_id, sku)
      );
    `);
    console.log("   ✓ products");

    await client.query(`
      CREATE TABLE IF NOT EXISTS stock_movements (
        id TEXT PRIMARY KEY,
        product_id TEXT,
        sku TEXT NOT NULL,
        product_name TEXT NOT NULL,
        movement_type TEXT NOT NULL,
        qty INTEGER NOT NULL,
        reference TEXT NOT NULL,
        recorded_by TEXT NOT NULL,
        notes TEXT,
        moved_at TIMESTAMPTZ NOT NULL
      );
    `);
    console.log("   ✓ stock_movements");

    await client.query(`
      CREATE TABLE IF NOT EXISTS sales (
        id TEXT PRIMARY KEY,
        sale_number TEXT NOT NULL,
        signature TEXT NOT NULL DEFAULT '',
        product_id TEXT,
        product_name TEXT NOT NULL DEFAULT '',
        quantity INTEGER NOT NULL DEFAULT 0,
        unit_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
        customer TEXT NOT NULL,
        payment_type TEXT NOT NULL DEFAULT 'cash',
        outlet_id TEXT,
        outlet_name TEXT NOT NULL DEFAULT '',
        staff_id TEXT,
        memo_number TEXT,
        route_id TEXT,
        status TEXT NOT NULL DEFAULT 'completed',
        approval_status TEXT NOT NULL DEFAULT 'pending',
        items INTEGER NOT NULL,
        total NUMERIC(14, 2) NOT NULL,
        profit NUMERIC(14, 2) NOT NULL,
        sold_by TEXT NOT NULL,
        sold_at TIMESTAMPTZ NOT NULL,
        date_label TEXT NOT NULL,
        tenant_id TEXT NOT NULL DEFAULT 'ferry',
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
    console.log("   ✓ sales");

    await client.query(`
      CREATE TABLE IF NOT EXISTS vessels (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        capacity INTEGER NOT NULL,
        vehicle_capacity INTEGER DEFAULT 0,
        tenant_id TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS routes (
        id TEXT PRIMARY KEY,
        origin TEXT NOT NULL,
        destination TEXT NOT NULL,
        duration_minutes INTEGER,
        tenant_id TEXT NOT NULL DEFAULT 'ferry',
        created_at TIMESTAMPTZ DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS schedules (
        id TEXT PRIMARY KEY,
        route_id TEXT REFERENCES routes(id) ON DELETE CASCADE,
        vessel_id TEXT REFERENCES vessels(id) ON DELETE SET NULL,
        departure_time TIME NOT NULL,
        days_of_week INTEGER[] DEFAULT '{1,2,3,4,5,6,7}',
        is_active BOOLEAN DEFAULT true,
        tenant_id TEXT NOT NULL DEFAULT 'ferry',
        created_at TIMESTAMPTZ DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS trips (
        id TEXT PRIMARY KEY,
        schedule_id TEXT REFERENCES schedules(id),
        vessel_id TEXT REFERENCES vessels(id),
        vessel_name TEXT,
        departure_date DATE NOT NULL,
        departure_time TIME,
        status TEXT NOT NULL DEFAULT 'scheduled',
        capacity INTEGER NOT NULL DEFAULT 100,
        booked_count INTEGER DEFAULT 0,
        tenant_id TEXT NOT NULL DEFAULT 'ferry',
        created_at TIMESTAMPTZ DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS bookings (
        id TEXT PRIMARY KEY,
        booking_number TEXT NOT NULL,
        customer_id TEXT REFERENCES customers(id),
        customer_name TEXT,
        trip_id TEXT REFERENCES trips(id),
        total_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
        payment_status TEXT DEFAULT 'pending',
        booking_status TEXT DEFAULT 'pending',
        payment_type TEXT DEFAULT 'cash',
        tenant_id TEXT NOT NULL DEFAULT 'ferry',
        created_at TIMESTAMPTZ DEFAULT now(),
        updated_at TIMESTAMPTZ DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS issued_tickets (
        id TEXT PRIMARY KEY,
        booking_id TEXT REFERENCES bookings(id) ON DELETE CASCADE,
        ticket_number TEXT UNIQUE NOT NULL,
        ticket_type_id TEXT REFERENCES products(id),
        passenger_name TEXT,
        vehicle_reg TEXT,
        status TEXT NOT NULL DEFAULT 'valid',
        qr_code TEXT,
        scanned_at TIMESTAMPTZ,
        scanned_by TEXT,
        tenant_id TEXT NOT NULL DEFAULT 'ferry',
        created_at TIMESTAMPTZ DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        booking_id TEXT REFERENCES bookings(id) ON DELETE CASCADE,
        amount NUMERIC(14, 2) NOT NULL,
        method TEXT NOT NULL DEFAULT 'cash',
        reference TEXT,
        status TEXT DEFAULT 'completed',
        tenant_id TEXT NOT NULL DEFAULT 'ferry',
        created_at TIMESTAMPTZ DEFAULT now()
      );
    `);
    console.log("   ✓ vessels, routes, schedules, trips, bookings, issued_tickets, payments");

    await client.query(`
      CREATE TABLE IF NOT EXISTS purchases (
        id TEXT PRIMARY KEY,
        purchase_number TEXT UNIQUE NOT NULL,
        supplier_id TEXT REFERENCES suppliers(id) ON DELETE SET NULL,
        supplier_name TEXT NOT NULL,
        product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
        product_name TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        unit_cost NUMERIC(14, 2) NOT NULL,
        total_amount NUMERIC(14, 2) NOT NULL,
        recorded_by TEXT NOT NULL,
        received_at TIMESTAMPTZ NOT NULL,
        status TEXT NOT NULL DEFAULT 'completed',
        reference TEXT,
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT now()
      );
    `);
    console.log("   ✓ purchases");
    console.log("   ✅ Schema recreated.\n");

    // ── Phase 3: Seed essential data ────────────────────────────────────────
    console.log("⏳ Phase 3/3 — Seeding essential data...");

    // Seed default outlet
    await client.query(`
      INSERT INTO outlets (id, name, code, address, is_active, created_at, updated_at)
      VALUES ('terminal-ftn-central', 'Freetown Terminal', 'FTN-CENTRAL', '23 Wilberforce St, Freetown', true, now(), now())
      ON CONFLICT (id) DO NOTHING;
    `);
    console.log("   ✓ Default outlet seeded");

    // Seed admin user
    const adminName = process.env.ADMIN_NAME || "Musa Noah Mentor";
    const adminEmail = process.env.ADMIN_EMAIL || process.env.NEXT_PUBLIC_LOGIN_EMAIL || "admin@ticketing.com";
    const adminPassword = process.env.ADMIN_PASSWORD || process.env.NEXT_PUBLIC_LOGIN_PASSWORD || "admin123";
    const adminHash = hashPassword(adminPassword);
    const adminInitials = getInitials(adminName);

    await client.query(`
      INSERT INTO app_users (id, username, email, name, role, initials, is_active, password_hash, outlet_id, can_approve, created_at, updated_at)
      VALUES ('user-admin', $1, $1, $2, 'super_admin', $3, true, $4, NULL, true, now(), now())
      ON CONFLICT (id) DO NOTHING;
    `, [adminEmail, adminName, adminInitials, adminHash]);
    console.log("   ✓ Admin user seeded");
    console.log("   ✅ Seed data inserted.\n");

    console.log("╔══════════════════════════════════════════════════════╗");
    console.log("║       ✅  DATABASE RESET COMPLETED SUCCESSFULLY     ║");
    console.log("╚══════════════════════════════════════════════════════╝");
    console.log("");
    console.log(`   Admin login: ${adminEmail} / ${adminPassword}`);
    console.log("");

  } catch (error) {
    console.error("\n❌ Reset failed:", error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main();
