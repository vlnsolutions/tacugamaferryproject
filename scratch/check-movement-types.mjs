import pg from 'pg';
const { Client } = pg;

async function check() {
  const client = new Client({
    connectionString: "postgresql://postgres:musa123@localhost:5432/Inventory"
  });

  try {
    await client.connect();
    const res = await client.query('SELECT DISTINCT movement_type FROM stock_movements');
    console.log('Movement Types:', res.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await client.end();
  }
}

check();
