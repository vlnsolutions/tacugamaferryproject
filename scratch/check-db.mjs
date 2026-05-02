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

async function check() {
    const client = await pool.connect();
    try {
        const tenants = await client.query("SELECT * FROM tenants");
        console.log("TENANTS:");
        console.table(tenants.rows);

        const outlets = await client.query("SELECT * FROM outlets");
        console.log("\nOUTLETS:");
        console.table(outlets.rows);

        const trips = await client.query("SELECT * FROM trips");
        console.log("\nTRIPS:");
        console.table(trips.rows);

        const products = await client.query("SELECT * FROM products");
        console.log("\nPRODUCTS:");
        console.table(products.rows.map(p => ({ id: p.id, name: p.name, price: p.selling_price, tenant: p.tenant_id })));
    } catch (e) {
        console.error(e);
    } finally {
        client.release();
        await pool.end();
    }
}

check();
