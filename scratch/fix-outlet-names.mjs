import pkg from 'pg';
const { Pool } = pkg;
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '../.env');
const envContent = fs.readFileSync(envPath, 'utf8');

const getEnvVar = (name) => {
  const match = envContent.match(new RegExp(`${name}=["']?([^"'\n]+)["']?`));
  return match ? match[1] : null;
};

const pool = new Pool({ connectionString: getEnvVar('DATABASE_URL') });

async function fixOutlets() {
  try {
    console.log('Fetching sales to fix outlets...');
    const sales = await pool.query('SELECT s.id, s.outlet_id, o.name FROM sales s JOIN outlets o ON s.outlet_id = o.id WHERE s.outlet_name = \'\' OR s.outlet_name IS NULL');
    console.log(`Found ${sales.rows.length} sales with missing outlet name.`);

    for (const row of sales.rows) {
        console.log(`Fixing sale ${row.id}: OutletName=${row.name}`);
        await pool.query(
            `UPDATE sales SET outlet_name = $1 WHERE id = $2`,
            [row.name, row.id]
        );
    }
    console.log('Outlet names fixed.');
  } catch (err) {
    console.error('Error fixing outlets:', err.message);
  } finally {
    await pool.end();
  }
}

fixOutlets();
