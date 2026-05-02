import pkg from "pg";
const { Pool } = pkg;
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, "../.env");
const envContent = fs.readFileSync(envPath, "utf-8");

const getEnvVar = (name) => {
  const match = envContent.match(new RegExp(`${name}=["']?([^"'\n]+)["']?`));
  return match ? match[1] : null;
};

const databaseUrl = getEnvVar("DATABASE_URL");
const pool = new Pool({ connectionString: databaseUrl });

async function bootstrap() {
    console.log("Forcing database bootstrap...");
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        
        console.log("Creating app_users table...");
        await client.query(`
            CREATE TABLE IF NOT EXISTS app_users (
                id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'sales_staff',
                initials TEXT NOT NULL,
                is_active BOOLEAN NOT NULL DEFAULT true,
                password_hash TEXT NOT NULL,
                outlet_id TEXT,
                can_approve BOOLEAN NOT NULL DEFAULT false,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
            );
        `);

        console.log("Creating roles table...");
        await client.query(`
            CREATE TABLE IF NOT EXISTS roles (
                id TEXT PRIMARY KEY,
                name TEXT UNIQUE NOT NULL,
                description TEXT,
                permissions TEXT[] DEFAULT '{}',
                created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
            );
        `);

        console.log("Creating outlets table...");
        await client.query(`
            CREATE TABLE IF NOT EXISTS outlets (
                id text PRIMARY KEY,
                name text UNIQUE NOT NULL,
                code text UNIQUE NOT NULL,
                address text NOT NULL DEFAULT '',
                is_active boolean NOT NULL DEFAULT true,
                created_at timestamptz NOT NULL DEFAULT now(),
                updated_at timestamptz NOT NULL DEFAULT now()
            );
        `);

        console.log("Creating categories table...");
        await client.query(`
            CREATE TABLE IF NOT EXISTS categories (
                id text PRIMARY KEY,
                name text UNIQUE NOT NULL,
                description text NOT NULL,
                color text NOT NULL,
                created_at timestamptz NOT NULL DEFAULT now()
            );
        `);

        console.log("Creating other core tables...");
        await client.query(`
            CREATE TABLE IF NOT EXISTS suppliers (id text PRIMARY KEY, name text NOT NULL, created_at timestamptz DEFAULT now());
            CREATE TABLE IF NOT EXISTS products (id text PRIMARY KEY, sku text UNIQUE NOT NULL, name text NOT NULL, category_id text, category_name text NOT NULL, unit text NOT NULL, qty_on_hand integer DEFAULT 0, supplier_id text, supplier_price numeric(14,2) DEFAULT 0, created_at timestamptz DEFAULT now());
            CREATE TABLE IF NOT EXISTS customers (id text PRIMARY KEY, name text UNIQUE NOT NULL, created_at timestamptz DEFAULT now());
            CREATE TABLE IF NOT EXISTS sales (id text PRIMARY KEY, sale_number text UNIQUE NOT NULL, total numeric(14,2) NOT NULL, sold_at timestamptz NOT NULL);
            CREATE TABLE IF NOT EXISTS stock_movements (id text PRIMARY KEY, product_id text, sku text NOT NULL, qty integer NOT NULL, moved_at timestamptz NOT NULL);
        `);

        console.log("Seeding Super Admin role...");
        await client.query(`
            INSERT INTO roles (id, name, description, permissions)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (id) DO NOTHING;
        `, ["role-super-admin", "super_admin", "Master administrative access with full system control", ["*"]]);

        // Finalize
        await client.query("COMMIT");
        console.log("Bootstrap complete. All tables created.");
    } catch (e) {
        await client.query("ROLLBACK");
        console.error("Bootstrap failed:", e.message);
    } finally {
        client.release();
        await pool.end();
    }
}

bootstrap();
