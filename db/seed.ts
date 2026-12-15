/** Loads the demo seed into DATABASE_URL, replacing what's there. Run: npm run db:seed */
import { config } from "dotenv";

config({ path: ".env.local" });

async function main() {
  const { resetDb } = await import("../lib/db");
  await resetDb();
  console.log("✓ Seeded demo data");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
