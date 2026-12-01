import { execFileSync } from "node:child_process";
import postgres from "postgres";
import { E2E_ADMIN, E2E_CONTENT, E2E_DATABASE_URL } from "./env";

/** Resets the isolated e2e database: schema, verified content, demo rates, two staff accounts. */
export default async function globalSetup(): Promise<void> {
  if (process.env.E2E_BASE_URL) return;
  const sql = postgres(E2E_DATABASE_URL, { max: 1, onnotice: () => undefined });
  await sql`drop schema if exists public cascade`;
  await sql`drop schema if exists drizzle cascade`;
  await sql`create schema public`;
  await sql.end();

  const env = { ...process.env, DATABASE_URL: E2E_DATABASE_URL };
  const run = (script: string, extra: Record<string, string> = {}, args: string[] = []) =>
    execFileSync(process.execPath, ["--import", "tsx", script, ...args], { env: { ...env, ...extra }, stdio: "inherit" });

  run("scripts/migrate.ts");
  run("scripts/seed.ts", {}, ["--demo"]);
  run("scripts/create-admin.ts", { ADMIN_EMAIL: E2E_ADMIN.email, ADMIN_PASSWORD: E2E_ADMIN.password, ADMIN_NAME: "E2E Admin" });
  run("scripts/create-admin.ts", { ADMIN_EMAIL: E2E_CONTENT.email, ADMIN_PASSWORD: E2E_CONTENT.password, ADMIN_NAME: "E2E Content" });

  const db = postgres(E2E_DATABASE_URL, { max: 1, onnotice: () => undefined });
  await db`update users set role = 'content_manager' where email = ${E2E_CONTENT.email}`;
  await db.end();
}
