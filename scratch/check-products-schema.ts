import { db } from "../lib/db";

async function checkSchema() {
  try {
    console.log("Checking 'products' table schema...");
    const res = await db.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'products';
    `);
    console.log("Products Table Columns:");
    console.table(res.rows);
    
    console.log("\nChecking 'suppliers' table schema...");
    const resSup = await db.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'suppliers';
    `);
    console.log("Suppliers Table Columns:");
    console.table(resSup.rows);

  } catch (err) {
    console.error("Error checking schema:", err);
  } finally {
    process.exit();
  }
}

checkSchema();
