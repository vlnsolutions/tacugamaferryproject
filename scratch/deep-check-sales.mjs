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
    
    console.log("Listing all indexes for 'sales' table...");
    const res = await client.query(`
      SELECT
          t.relname as table_name,
          i.relname as index_name,
          a.attname as column_name
      FROM
          pg_class t,
          pg_class i,
          pg_index ix,
          pg_attribute a
      WHERE
          t.oid = ix.indrelid
          AND i.oid = ix.indexrelid
          AND a.attrelid = t.oid
          AND a.attnum = ANY(ix.indkey)
          AND t.relkind = 'r'
          AND t.relname = 'sales'
      ORDER BY
          t.relname,
          i.relname;
    `);
    console.table(res.rows);

    console.log("\nListing all constraints for 'sales' table...");
    const conRes = await client.query(`
      SELECT conname, contype 
      FROM pg_constraint 
      WHERE conrelid = 'sales'::regclass;
    `);
    console.table(conRes.rows);

  } catch (err) {
    console.error(err);
  } finally {
    await client.end();
  }
}

check();
