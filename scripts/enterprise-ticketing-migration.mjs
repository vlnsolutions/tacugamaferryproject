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

async function migrate() {
    console.log("Starting Enterprise Ticketing Migration...");
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        
        console.log("Creating tenants table...");
        await client.query(`
            CREATE TABLE IF NOT EXISTS tenants (
                id TEXT PRIMARY KEY,
                name TEXT UNIQUE NOT NULL,
                slug TEXT UNIQUE NOT NULL,
                logo_url TEXT,
                primary_color TEXT,
                secondary_color TEXT,
                pricing_config JSONB DEFAULT '{}',
                ticket_rules JSONB DEFAULT '{}',
                is_active BOOLEAN NOT NULL DEFAULT true,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
            );
        `);

        console.log("Creating ticketing tables...");
        await client.query(`
            CREATE TABLE IF NOT EXISTS vessels (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                capacity INTEGER NOT NULL,
                vehicle_capacity INTEGER DEFAULT 0,
                tenant_id TEXT REFERENCES tenants(id),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
            );

            CREATE TABLE IF NOT EXISTS ticket_types (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT,
                price NUMERIC(14,2) NOT NULL,
                currency TEXT NOT NULL DEFAULT 'SLL',
                category TEXT NOT NULL,
                transport_type TEXT,
                is_active BOOLEAN DEFAULT true,
                metadata JSONB DEFAULT '{}',
                tenant_id TEXT REFERENCES tenants(id),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
            );

            CREATE TABLE IF NOT EXISTS schedules (
                id TEXT PRIMARY KEY,
                route TEXT NOT NULL,
                departure_time TEXT NOT NULL,
                arrival_time TEXT,
                days_of_week INTEGER[] NOT NULL,
                vessel_id TEXT REFERENCES vessels(id),
                tenant_id TEXT REFERENCES tenants(id),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
            );

            CREATE TABLE IF NOT EXISTS trips (
                id TEXT PRIMARY KEY,
                schedule_id TEXT REFERENCES schedules(id),
                vessel_name TEXT NOT NULL,
                departure_date DATE NOT NULL,
                status TEXT NOT NULL DEFAULT 'scheduled',
                capacity INTEGER NOT NULL,
                booked_count INTEGER DEFAULT 0,
                tenant_id TEXT REFERENCES tenants(id),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
            );

            CREATE TABLE IF NOT EXISTS bookings (
                id TEXT PRIMARY KEY,
                booking_number TEXT UNIQUE NOT NULL,
                customer_id TEXT NOT NULL,
                customer_name TEXT NOT NULL,
                total_amount NUMERIC(14,2) NOT NULL,
                currency TEXT NOT NULL DEFAULT 'SLL',
                status TEXT NOT NULL DEFAULT 'pending',
                payment_status TEXT NOT NULL DEFAULT 'unpaid',
                payment_type TEXT NOT NULL,
                trip_id TEXT REFERENCES trips(id),
                tour_date DATE,
                tenant_id TEXT REFERENCES tenants(id),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
            );

            CREATE TABLE IF NOT EXISTS issued_tickets (
                id TEXT PRIMARY KEY,
                booking_id TEXT REFERENCES bookings(id),
                ticket_type_id TEXT REFERENCES ticket_types(id),
                ticket_type_name TEXT NOT NULL,
                passenger_name TEXT,
                passenger_id TEXT,
                vehicle_reg TEXT,
                qr_code TEXT UNIQUE NOT NULL,
                status TEXT NOT NULL DEFAULT 'valid',
                scanned_at TIMESTAMP WITH TIME ZONE,
                scanned_by TEXT,
                tenant_id TEXT REFERENCES tenants(id),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
            );
        `);

        const existingTables = [
            "app_users",
            "roles",
            "outlets",
            "categories",
            "suppliers",
            "products",
            "customers",
            "sales",
            "stock_movements"
        ];

        for (const table of existingTables) {
            console.log(`Adding tenant_id to ${table}...`);
            await client.query(`
                ALTER TABLE ${table} 
                ADD COLUMN IF NOT EXISTS tenant_id TEXT REFERENCES tenants(id);
            `);
        }

        console.log("Seeding initial tenants...");
        await client.query(`
            INSERT INTO tenants (id, name, slug, primary_color, pricing_config, ticket_rules)
            VALUES 
            ('tenant-tacugama', 'Tacugama Chimpanzee Sanctuary', 'tacugama', '#1a472a', 
             '{"defaultCurrency": "SLL", "taxRate": 0.15, "discountsEnabled": true}', 
             '{"allowRefunds": true, "validityDays": 30, "transferable": false}'),
            ('ferry', 'Great Scarcies Ferry', 'ferry', '#004a99', 
             '{"defaultCurrency": "SLL", "taxRate": 0.05, "discountsEnabled": false}', 
             '{"allowRefunds": false, "validityDays": 1, "transferable": true}')
            ON CONFLICT (id) DO NOTHING;
        `);

        // Assign existing data to Tacugama by default
        for (const table of existingTables) {
            await client.query(`UPDATE ${table} SET tenant_id = 'tenant-tacugama' WHERE tenant_id IS NULL`);
            // await client.query(`ALTER TABLE ${table} ALTER COLUMN tenant_id SET NOT NULL`);
        }

        await client.query("COMMIT");
        console.log("Enterprise Migration complete.");
    } catch (e) {
        await client.query("ROLLBACK");
        console.error("Migration failed:", e.message);
    } finally {
        client.release();
        await pool.end();
    }
}

migrate();
