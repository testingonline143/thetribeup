import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const dbUrl = process.env.DATABASE_URL;

if (!dbUrl) {
  throw new Error("[db] DATABASE_URL is not set — cannot start without a database.");
}

export const pool = new pg.Pool({
  connectionString: dbUrl,
  connectionTimeoutMillis: 5000,
  max: 10,
});

export const db = drizzle(pool, { schema });
