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

async function finalSync() {
  try {
    console.log('Final sync of sales data...');
    
    // Update missing outlet names
    await pool.query(`
        UPDATE sales s
        SET outlet_name = o.name
        FROM outlets o
        WHERE s.outlet_id = o.id AND (s.outlet_name = '' OR s.outlet_name IS NULL)
    `);
    
    // Update missing product names
    await pool.query(`
        UPDATE sales s
        SET product_name = p.name
        FROM products p
        WHERE s.product_id = p.id AND (s.product_name = '' OR s.product_name IS NULL)
    `);
    
    // Update totals and profits where they are 0
    const sales = await pool.query('SELECT s.id, s.quantity, s.unit_price, p.unit_cost FROM sales s JOIN products p ON s.product_id = p.id WHERE s.total = 0 OR s.profit = 0');
    for (const row of sales.rows) {
        const total = Number((row.quantity * row.unit_price).toFixed(2));
        const profit = Number((total - (row.quantity * row.unit_cost)).toFixed(2));
        await pool.query('UPDATE sales SET total = $1, profit = $2 WHERE id = $3', [total, profit, row.id]);
    }

    console.log('Final sync complete.');
  } catch (err) {
    console.error('Error during final sync:', err.message);
  } finally {
    await pool.end();
  }
}

finalSync();
