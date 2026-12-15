import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set — copy .env.example to .env.local.");

// Reuse one connection pool across hot reloads in development (a new one if DATABASE_URL changes).
const globalForDb = globalThis as unknown as { kikiSql?: ReturnType<typeof postgres>; kikiUrl?: string };
if (globalForDb.kikiSql && globalForDb.kikiUrl !== url) void globalForDb.kikiSql.end({ timeout: 5 });
const client = globalForDb.kikiSql && globalForDb.kikiUrl === url ? globalForDb.kikiSql : postgres(url, { max: 10 });
if (process.env.NODE_ENV !== "production") Object.assign(globalForDb, { kikiSql: client, kikiUrl: url });

export const db = drizzle(client, { schema });
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
