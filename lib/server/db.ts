import "server-only";
import mysql, { type Pool, type PoolOptions, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";
import { COLUMN_ADDITIONS, MIGRATIONS, SCHEMA } from "./schema";

/**
 * MySQL / MariaDB connection.
 *
 * Configure with DATABASE_URL (mysql://user:pass@127.0.0.1:3306/dbname) or
 * MYSQL_HOST / MYSQL_PORT / MYSQL_USER / MYSQL_PASSWORD / MYSQL_DATABASE.
 * On Hostinger use host 127.0.0.1 (not "localhost": it can resolve to IPv6).
 */

export function dbConfig(): PoolOptions | null {
  const url = process.env.DATABASE_URL;
  const base: PoolOptions = {
    connectionLimit: 5,
    charset: "utf8mb4",
    timezone: "Z", // every DATETIME is UTC
    dateStrings: true, // we convert to ISO ourselves (see iso()/sqlTime())
    connectTimeout: 10_000,
  };
  if (url) {
    try {
      const u = new URL(url);
      return {
        ...base,
        host: u.hostname,
        port: Number(u.port || 3306),
        user: decodeURIComponent(u.username),
        password: decodeURIComponent(u.password),
        database: decodeURIComponent(u.pathname.replace(/^\//, "")),
      };
    } catch {
      return null;
    }
  }
  if (!process.env.MYSQL_DATABASE || !process.env.MYSQL_USER) return null;
  return {
    ...base,
    host: process.env.MYSQL_HOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD ?? "",
    database: process.env.MYSQL_DATABASE,
  };
}

export const dbConfigured = () => dbConfig() !== null;

/** Where the connection settings come from, without the password. */
export function describeDb() {
  const cfg = dbConfig();
  if (!cfg) return null;
  return { via: process.env.DATABASE_URL ? "DATABASE_URL" : "MYSQL_* variables", host: String(cfg.host), port: Number(cfg.port), database: String(cfg.database), user: String(cfg.user) };
}

export class DbNotConfigured extends Error {
  constructor() {
    super("The database is not set up. Add DATABASE_URL (or MYSQL_* variables) to .env.local and restart.");
  }
}

// Kept on globalThis so dev hot reloads do not open a new pool each time.
const g = globalThis as unknown as { __idPool?: Pool; __idSchema?: Promise<void> };

function pool(): Pool {
  const cfg = dbConfig();
  if (!cfg) throw new DbNotConfigured();
  return (g.__idPool ??= mysql.createPool(cfg));
}

// "Already there" and "already gone": a migration that stopped halfway is simply run again from its start.
const ALREADY_DONE = new Set([1060, 1061, 1091]); // duplicate column, duplicate key, nothing to drop

async function migrate() {
  const applied = async (db: Pick<Pool, "query">) => new Set((await db.query<RowDataPacket[]>("SELECT id FROM schema_migrations"))[0].map((r) => r.id as string));
  const before = await applied(pool());
  if (MIGRATIONS.every((m) => before.has(m.id))) return;

  // One process at a time: a build and the running site can start together.
  const conn = await pool().getConnection();
  try {
    const [[lock]] = await conn.query<RowDataPacket[]>("SELECT GET_LOCK('insanedev_migrate', 60) AS ok");
    if (Number(lock.ok) !== 1) throw new Error("Another process is still updating the database tables.");
    const done = await applied(conn);
    for (const m of MIGRATIONS) {
      if (done.has(m.id)) continue;
      for (const stmt of m.sql) {
        try {
          await conn.query(stmt);
        } catch (err) {
          if (!ALREADY_DONE.has((err as { errno?: number }).errno ?? 0)) throw err;
        }
      }
      await conn.query("INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)", [m.id, sqlTime()]);
    }
  } finally {
    await conn.query("DO RELEASE_LOCK('insanedev_migrate')").catch(() => {});
    conn.release();
  }
}

/** Creates the tables on first use. Cheap after that (one promise). */
function ready(): Promise<void> {
  g.__idSchema ??= (async () => {
    for (const stmt of SCHEMA) await pool().query(stmt);
    // Add columns that older databases do not have yet.
    for (const c of COLUMN_ADDITIONS) {
      const [found] = await pool().query<RowDataPacket[]>(
        "SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?",
        [c.table, c.column],
      );
      if (found.length === 0) {
        try {
          await pool().query(`ALTER TABLE \`${c.table}\` ADD COLUMN \`${c.column}\` ${c.ddl}`);
        } catch (err) {
          if ((err as { errno?: number }).errno !== 1060) throw err; // 1060 = another process added it first
        }
      }
    }
    await migrate();
  })().catch((err) => {
    g.__idSchema = undefined; // try again next time instead of failing forever
    throw err;
  });
  return g.__idSchema;
}

export async function query<T extends RowDataPacket = RowDataPacket>(sql: string, params: unknown[] = []): Promise<T[]> {
  await ready();
  const [rows] = await pool().query<T[]>(sql, params);
  return rows;
}

export async function exec(sql: string, params: unknown[] = []): Promise<ResultSetHeader> {
  await ready();
  const [res] = await pool().query<ResultSetHeader>(sql, params);
  return res;
}

/** Run several statements on one connection in a transaction. */
export async function transaction<T>(fn: (run: (sql: string, params?: unknown[]) => Promise<ResultSetHeader>) => Promise<T>): Promise<T> {
  await ready();
  const conn = await pool().getConnection();
  try {
    await conn.beginTransaction();
    const out = await fn(async (sql, params = []) => (await conn.query<ResultSetHeader>(sql, params))[0]);
    await conn.commit();
    return out;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// --- value helpers -----------------------------------------------------------

/** "2026-12-20 10:29:16.878" (UTC) to "2026-12-20T10:29:16.878Z". */
export const iso = (v: string | null | undefined): string | null => (v ? v.replace(" ", "T").replace(/(\.\d+)?$/, (m) => (m || ".000") + "Z") : null);
/** ISO string to a UTC DATETIME(3) literal. */
export const sqlTime = (isoString: string | Date = new Date()): string =>
  (typeof isoString === "string" ? new Date(isoString) : isoString).toISOString().replace("T", " ").replace("Z", "");
/** MySQL returns JSON columns parsed, MariaDB as text. Accept both. */
export const fromJson = <T>(v: unknown, fallback: T): T => {
  if (v == null) return fallback;
  if (typeof v === "string") {
    try {
      return JSON.parse(v) as T;
    } catch {
      return fallback;
    }
  }
  return v as T;
};
