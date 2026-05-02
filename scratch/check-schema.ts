
import { db } from "../lib/db";

async function checkSchema() {
  try {
    const result = await db.query(
      "SELECT column_name FROM information_schema.columns WHERE table_name = 'ferry_app_users' ORDER BY column_name"
    );
    console.log("Columns in ferry_app_users:");
    console.log(result.rows.map(r => r.column_name));
  } catch (error) {
    console.error("Error checking schema:", error);
  } finally {
    await db.end();
  }
}

checkSchema();
