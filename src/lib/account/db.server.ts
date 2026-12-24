import "@tanstack/react-start/server-only";

export type Query = <T = Record<string, unknown>>(sql: string, args?: unknown[]) => Promise<T[]>;

/** Everything the account system stores. Letters arrive already locked; there is no key here. */
export const SCHEMA = [
  `create table if not exists hw_codes (
    email text primary key, salt text not null, code_hash text not null,
    expires_at timestamptz not null, tries int not null default 0,
    sent_at timestamptz not null, window_start timestamptz not null, sent_count int not null default 1)`,
  `create table if not exists hw_sessions (
    token_hash text primary key, email text not null,
    created_at timestamptz not null default now(), expires_at timestamptz not null)`,
  `create index if not exists hw_sessions_email on hw_sessions (email)`,
  `create table if not exists hw_members (
    ref text primary key, email text, expires_at timestamptz, lifetime boolean not null default false,
    created_at timestamptz not null default now())`,
  `create index if not exists hw_members_email on hw_members (email)`,
  `create table if not exists hw_promo (
    code text not null, device_key text not null, redeemed_at timestamptz not null default now(),
    primary key (code, device_key))`,
  `create table if not exists hw_backups (
    email text primary key, version int not null, blob text not null,
    updated_at timestamptz not null default now())`,
];

export function hasDatabase(): boolean {
  return !!process.env.DATABASE_URL?.trim();
}

let ready: Promise<Query> | undefined;

export function database(): Promise<Query> {
  ready ??= open().catch((err) => {
    ready = undefined;
    throw err;
  });
  return ready;
}

async function open(): Promise<Query> {
  const { default: pg } = await import("pg");
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL?.trim(), max: 5 });
  pool.on("error", (err) => console.error("[account] database connection lost:", err.message));
  const query: Query = async (sql, args = []) => (await pool.query(sql, args)).rows as never;
  for (const statement of SCHEMA) await query(statement);
  return query;
}
