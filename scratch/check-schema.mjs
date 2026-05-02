import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, "../.env");
const envContent = fs.readFileSync(envPath, "utf-8");

const getEnvVar = (name) => {
  const match = envContent.match(new RegExp(`${name}=["']?([^"'\n]+)["']?`));
  return match ? match[1] : null;
};

const databaseUrl = getEnvVar("DATABASE_URL");

async function check() {
  const client = new pg.Client({
    connectionString: databaseUrl
  });

  try {
    await client.connect();
    
    console.log("Checking 'products' table schema...");
    const res = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'products';
    `);
    console.log("Products Table Columns:");
    console.table(res.rows);
    
    console.log("\nChecking 'suppliers' table schema...");
    const resSup = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'suppliers';
    `);
    console.log("Suppliers Table Columns:");
    console.table(resSup.rows);

  } catch (err) {
    console.error(err);
  } finally {
    await client.end();
  }
}

check();
