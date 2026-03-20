import postgres from "postgres";

const globalForDb = globalThis as unknown as { db: postgres.Sql | undefined };

export const db =
  globalForDb.db ??
  postgres(process.env.DATABASE_URL!, {
    max: 10,
    idle_timeout: 30,
  });

if (process.env.NODE_ENV !== "production") globalForDb.db = db;
