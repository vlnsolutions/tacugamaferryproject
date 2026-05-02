import { getSalesData, ensureDatabaseSetup } from "../lib/server/inventory-service";
import fs from "fs";

async function debug() {
  try {
    console.log("Ensuring database setup...");
    await ensureDatabaseSetup();
    console.log("Fetching sales data...");
    const sales = await getSalesData();
    console.log("Sales count:", sales.length);
  } catch (err) {
    console.error("DEBUG ERROR:", err);
    fs.writeFileSync("debug_error.txt", err instanceof Error ? err.stack || err.message : String(err));
  } finally {
    process.exit();
  }
}

debug();
