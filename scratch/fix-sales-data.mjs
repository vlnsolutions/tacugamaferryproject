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

async function fixExistingSales() {
  try {
    console.log('Fetching sales to fix...');
    const sales = await pool.query('SELECT s.*, p.name as p_name, p.unit_cost FROM sales s JOIN products p ON s.product_id = p.id');
    console.log(`Found ${sales.rows.length} sales to check.`);

    for (const row of sales.rows) {
        const qty = Number(row.quantity || 0);
        const price = Number(row.unit_price || 0);
        const unitCost = Number(row.unit_cost || 0);
        
        const total = Number((qty * price).toFixed(2));
        const profit = Number((total - (qty * unitCost)).toFixed(2));
        const productName = row.product_name || row.p_name;

        console.log(`Fixing sale ${row.sale_number}: Total=${total}, Profit=${profit}, Name=${productName}`);
        
        await pool.query(
            `UPDATE sales SET total = $1, profit = $2, product_name = $3, items = $4 WHERE id = $5`,
            [total, profit, productName, qty, row.id]
        );
    }
    console.log('All existing sales fixed.');
  } catch (err) {
    console.error('Error fixing sales:', err.message);
  } finally {
    await pool.end();
  }
}

fixExistingSales();
