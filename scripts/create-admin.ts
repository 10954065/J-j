import "dotenv/config";
import { hash } from "@node-rs/argon2";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";

/** Creates (or resets the password of) the first super administrator from environment variables. */
async function main(): Promise<void> {
  const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
  if (!DATABASE_URL) throw new Error("DATABASE_URL is not set");
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD");
  if (ADMIN_PASSWORD.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters");

  const client = postgres(DATABASE_URL, { max: 1, onnotice: () => undefined });
  const db = drizzle(client, { schema });
  try {
    const passwordHash = await hash(ADMIN_PASSWORD);
    const email = ADMIN_EMAIL.trim().toLowerCase();
    const [existing] = await db.select({ id: schema.users.id }).from(schema.users).where(sql`lower(${schema.users.email}) = ${email}`);
    if (existing) {
      await db.update(schema.users).set({ passwordHash, active: true, role: "super_admin" }).where(sql`${schema.users.id} = ${existing.id}`);
      process.stdout.write(`Updated administrator ${email}.\n`);
    } else {
      await db.insert(schema.users).values({ email, name: ADMIN_NAME?.trim() || "Administrator", passwordHash, role: "super_admin" });
      process.stdout.write(`Created administrator ${email}.\n`);
    }
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`create-admin failed: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
