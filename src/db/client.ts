/**
 * Database client — dual mode:
 *   production / Neon:  @neondatabase/serverless HTTP driver
 *   local / Docker:     postgres (node-postgres compatible)
 *
 * Detection: DATABASE_URL contains "localhost" or "127.0.0.1"
 */
import * as schema from "./schema";

function isLocal(url: string) {
  return url.includes("localhost") || url.includes("127.0.0.1");
}

const url = process.env.DATABASE_URL!;

// Lazy singletons — only one branch is loaded per process
let _db: ReturnType<typeof buildNeon> | ReturnType<typeof buildLocal> | null = null;

function buildNeon() {
  const { neon } = require("@neondatabase/serverless") as typeof import("@neondatabase/serverless");
  const { drizzle } = require("drizzle-orm/neon-http") as typeof import("drizzle-orm/neon-http");
  const sql = neon(url);
  return drizzle(sql, { schema });
}

function buildLocal() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const postgresModule = require("postgres");
  const postgres = postgresModule.default ?? postgresModule;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { drizzle } = require("drizzle-orm/postgres-js") as typeof import("drizzle-orm/postgres-js");
  const client = postgres(url, { max: 10 });
  return drizzle(client, { schema });
}

export function getDb() {
  if (!_db) {
    _db = isLocal(url) ? buildLocal() : buildNeon();
  }
  return _db;
}

// Named export for backwards compatibility with existing services
export const db = new Proxy({} as ReturnType<typeof buildNeon>, {
  get(_target, prop) {
    return (getDb() as any)[prop];
  },
});

export type Db = typeof db;
