import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;
/** A transaction handle — same query surface as the database. */
export type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type DbOrTx = Database | Tx;

declare global {
  var __jjDb: { db: Database; client: postgres.Sql } | undefined;
}

function create(): { db: Database; client: postgres.Sql } {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const client = postgres(url, {
    max: Number(process.env.DATABASE_POOL_MAX ?? 5),
    // Required for transaction-mode poolers (Neon/Supabase pgbouncer).
    prepare: false,
    onnotice: () => undefined,
  });
  return { db: drizzle(client, { schema }), client };
}

/** Reuse one pool per process (survives Next.js dev hot reloads). */
function instance(): { db: Database; client: postgres.Sql } {
  if (!globalThis.__jjDb) globalThis.__jjDb = create();
  return globalThis.__jjDb;
}

export const db: Database = new Proxy({} as Database, {
  get(_target, prop) {
    const target = instance().db;
    const value = Reflect.get(target, prop, target);
    return typeof value === "function" ? value.bind(target) : value;
  },
});

export async function closeDb(): Promise<void> {
  if (globalThis.__jjDb) {
    await globalThis.__jjDb.client.end({ timeout: 5 });
    globalThis.__jjDb = undefined;
  }
}

export { schema };
