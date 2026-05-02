import pkg from "pg";
const { Pool } = pkg;
import path from "path";
import { fileURLToPath } from "url";

import fs from "fs";

// Load environment variables from .env file manually
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, "../.env");
const envContent = fs.readFileSync(envPath, "utf-8");

const getEnvVar = (name) => {
  const match = envContent.match(new RegExp(`${name}=["']?([^"'\n]+)["']?`));
  return match ? match[1] : null;
};

const databaseUrl = getEnvVar("DATABASE_URL");

if (!databaseUrl) {
  console.error("DATABASE_URL is not defined in .env");
  process.exit(1);
}

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: databaseUrl.includes("sslmode=require") ? { rejectUnauthorized: false } : undefined,
});

async function resetDatabase() {
  console.log("Starting database reset...");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    
    // Drop all tables
    const tables = [
      "sales",
      "stock_movements",
      "products",
      "customers",
      "notifications",
      "suppliers",
      "categories",
      "outlets",
      "roles",
      "app_users"
    ];

    console.log("Dropping existing tables...");
    for (const table of tables) {
      await client.query(`DROP TABLE IF EXISTS ${table} CASCADE;`);
    }

    await client.query("COMMIT");
    console.log("Database successfully cleared.");
    console.log("The next time you start the app, it will reinitialize the tables and create the superadmin account.");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Failed to reset database:", error);
  } finally {
    client.release();
    await pool.end();
  }
}

resetDatabase();
