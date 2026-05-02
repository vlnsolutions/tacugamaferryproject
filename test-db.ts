// test-db.ts
import { ensureDatabaseSetup } from "./lib/server/ticketing-service";

async function run() {
  try {
    await ensureDatabaseSetup();
    console.log("SUCCESS");
  } catch (e) {
    console.error("FAILED:", e);
  }
}

run();
