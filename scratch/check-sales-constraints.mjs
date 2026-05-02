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
    
    console.log("Listing constraints for 'sales' table...");
    const res = await client.query(`
      SELECT conname, contype 
      FROM pg_constraint 
      WHERE conrelid = 'sales'::regclass;
    `);
    console.table(res.rows);

    console.log("\nChecking for duplicate sale numbers...");
    const dupRes = await client.query(`
      SELECT sale_number, COUNT(*) 
      FROM sales 
      GROUP BY sale_number 
      HAVING COUNT(*) > 1;
    `);
    console.table(dupRes.rows);

  } catch (err) {
    console.error(err);
  } finally {
    await client.end();
  }
}

check();
