import pg from 'pg';
const { Client } = pg;

async function checkSales() {
  const client = new Client({
    connectionString: "postgresql://postgres:musa123@localhost:5432/Inventory"
  });

  try {
    await client.connect();
    console.log("Connected to database.");

    // Check sales table constraints
    const constraints = await client.query(`
      SELECT conname, contype, pg_get_constraintdef(oid) as def
      FROM pg_constraint
      WHERE conrelid = 'sales'::regclass;
    `);
    console.log("\nSales Table Constraints:");
    console.table(constraints.rows);

    // Check for unique indexes that might not be constraints
    const indexes = await client.query(`
      SELECT indexname, indexdef
      FROM pg_indexes
      WHERE tablename = 'sales';
    `);
    console.log("\nSales Table Indexes:");
    console.table(indexes.rows);

    // Check app_users
    const users = await client.query(`SELECT id, username, role, outlet_id FROM app_users;`);
    console.log("\nApp Users:");
    console.table(users.rows);

    // Check outlets
    const outlets = await client.query(`SELECT id, name FROM outlets;`);
    console.log("\nOutlets:");
    console.table(outlets.rows);

  } catch (err) {
    console.error("Error:", err);
  } finally {
    await client.end();
  }
}

checkSales();
