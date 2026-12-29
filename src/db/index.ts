import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;
const g = globalThis as unknown as { pool?: pg.Pool; poolConnectionString?: string };
if (g.pool && g.poolConnectionString !== connectionString) {
  void g.pool.end();
  g.pool = undefined;
}
const pool =
  g.pool ??
  new pg.Pool({ connectionString, max: 10, connectionTimeoutMillis: 5000, idleTimeoutMillis: 30000 });
if (process.env.NODE_ENV !== "production") {
  g.pool = pool;
  g.poolConnectionString = connectionString;
}

export const db = drizzle(pool, { schema });
export type Db = typeof db;
