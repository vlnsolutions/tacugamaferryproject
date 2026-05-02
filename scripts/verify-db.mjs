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

async function verify() {
  try {
    const res = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'");
    console.log("Database Connection: OK");
    console.log("Existing Tables:", res.rows.map(t => t.table_name).join(", "));
    
    if (res.rows.find(t => t.table_name === 'roles')) {
        const roles = await pool.query("SELECT name FROM roles");
        console.log("Seeded Roles:", roles.rows.map(r => r.name).join(", "));
    } else {
        console.log("CRITICAL ERROR: 'roles' table is missing!");
    }
  } catch (e) {
    console.error("Database Error:", e.message);
  } finally {
    await pool.end();
  }
}

verify();
