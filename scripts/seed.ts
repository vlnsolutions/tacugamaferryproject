import { ensureDatabaseSetup } from "@/lib/server/ticketing-service";

async function main() {
  console.log("🌱 Starting database seeding...");
  try {
    await ensureDatabaseSetup();
    console.log("✅ Seeding completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  }
}

main();
