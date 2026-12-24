import "@tanstack/react-start/server-only";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import type { Query } from "./db.server";

const MINUTE = 60_000;
const CODE_LIFE = 10 * MINUTE;
const SESSION_LIFE = 180 * 24 * 60 * MINUTE;
const MAX_TRIES = 5;
const MAX_PER_HOUR = 6;
export const MAX_BACKUP = 4_000_000;

export type Membership = { expiresAt: string | null; lifetime: boolean };
export type StripeFinder = (email: string) => Promise<{ ref: string; expiresAt: string }[]>;
export type Mailer = (to: string, code: string) => Promise<void>;

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export function cleanEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@<>"',;:]+@[^\s@<>"',;:]+\.[^\s@<>"',;:.]{2,}$/.test(email)
    ? email
    : null;
}

/** Sends a six-digit code. Asking too often is refused without saying anything about the address. */
export async function sendCode(
  q: Query,
  mail: Mailer,
  email: string,
  now = new Date(),
): Promise<"sent" | "wait"> {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const salt = randomBytes(16).toString("hex");
  const rows = await q(
    `insert into hw_codes (email, salt, code_hash, expires_at, tries, sent_at, window_start, sent_count)
     values ($1, $2, $3, $4, 0, $5, $5, 1)
     on conflict (email) do update set
       salt = excluded.salt, code_hash = excluded.code_hash, expires_at = excluded.expires_at, tries = 0,
       sent_at = excluded.sent_at,
       window_start = case when hw_codes.window_start < $6 then excluded.sent_at else hw_codes.window_start end,
       sent_count = case when hw_codes.window_start < $6 then 1 else hw_codes.sent_count + 1 end
     where hw_codes.sent_at < $7 and (hw_codes.window_start < $6 or hw_codes.sent_count < ${MAX_PER_HOUR})
     returning email`,
    [
      email,
      salt,
      sha(salt + code),
      new Date(+now + CODE_LIFE),
      now,
      new Date(+now - 60 * MINUTE),
      new Date(+now - MINUTE),
    ],
  );
  if (!rows.length) return "wait";
  await mail(email, code);
  return "sent";
}

/** Trades a code for a session. The code works once. */
export async function checkCode(
  q: Query,
  email: string,
  code: string,
  now = new Date(),
): Promise<string | null> {
  const [row] = await q<{ salt: string; code_hash: string }>(
    `update hw_codes set tries = tries + 1
     where email = $1 and tries < ${MAX_TRIES} and expires_at > $2 returning salt, code_hash`,
    [email, now],
  );
  if (!row) return null;
  const right = timingSafeEqual(Buffer.from(sha(row.salt + code)), Buffer.from(row.code_hash));
  if (!right) return null;
  // Two taps at once: only the one that removes the code gets a session.
  const used = await q(
    `update hw_codes set expires_at = $2 where email = $1 and code_hash = $3 and expires_at > $2 returning email`,
    [email, now, row.code_hash],
  );
  if (!used.length) return null;
  const token = randomBytes(32).toString("base64url");
  await q(`insert into hw_sessions (token_hash, email, expires_at) values ($1, $2, $3)`, [
    sha(token),
    email,
    new Date(+now + SESSION_LIFE),
  ]);
  await q(`delete from hw_sessions where expires_at < $1`, [now]);
  return token;
}

export async function whoIs(
  q: Query,
  token: string | null,
  now = new Date(),
): Promise<string | null> {
  if (!token) return null;
  const [row] = await q<{ email: string }>(
    `select email from hw_sessions where token_hash = $1 and expires_at > $2`,
    [sha(token), now],
  );
  return row?.email ?? null;
}

export async function signOut(q: Query, token: string | null): Promise<void> {
  if (token) await q(`delete from hw_sessions where token_hash = $1`, [sha(token)]);
}

export async function recordMembership(
  q: Query,
  m: { ref: string; email: string | null; expiresAt: string | null; lifetime?: boolean },
): Promise<void> {
  await q(
    `insert into hw_members (ref, email, expires_at, lifetime) values ($1, $2, $3, $4)
     on conflict (ref) do update set email = coalesce(hw_members.email, excluded.email)`,
    [m.ref, m.email, m.expiresAt, !!m.lifetime],
  );
}

/** The longest membership for an address, looking in Stripe when nothing current is stored. */
export async function membershipFor(
  q: Query,
  email: string,
  stripe?: StripeFinder,
  now = new Date(),
): Promise<Membership | null> {
  const stored = async (): Promise<Membership | null> => {
    const [row] = await q<{ expires_at: string | Date | null; lifetime: boolean }>(
      `select expires_at, lifetime from hw_members where email = $1 and (lifetime or expires_at > $2)
       order by lifetime desc, expires_at desc limit 1`,
      [email, now],
    );
    if (!row) return null;
    return {
      lifetime: row.lifetime,
      expiresAt: row.lifetime || !row.expires_at ? null : new Date(row.expires_at).toISOString(),
    };
  };
  const have = await stored();
  if (have || !stripe) return have;
  try {
    for (const p of await stripe(email)) await recordMembership(q, { ...p, email });
  } catch (err) {
    console.error("[account] could not look in Stripe:", err instanceof Error ? err.message : err);
  }
  return stored();
}

export type Backup = { version: number; blob: string };

export async function readBackup(q: Query, email: string): Promise<Backup | null> {
  const [row] = await q<Backup>(`select version, blob from hw_backups where email = $1`, [email]);
  return row ?? null;
}

/** Saves only on top of the version the phone last saw, so two phones cannot overwrite each other. */
export async function writeBackup(
  q: Query,
  email: string,
  blob: string,
  base: number,
): Promise<number | null> {
  const rows =
    base === 0
      ? await q<{ version: number }>(
          `insert into hw_backups (email, version, blob) values ($1, 1, $2) on conflict (email) do nothing returning version`,
          [email, blob],
        )
      : await q<{ version: number }>(
          `update hw_backups set version = version + 1, blob = $2, updated_at = now()
           where email = $1 and version = $3 returning version`,
          [email, blob, base],
        );
  return rows[0]?.version ?? null;
}

export async function deleteBackup(q: Query, email: string): Promise<void> {
  await q(`delete from hw_backups where email = $1`, [email]);
}

/** Removes the account. A paid membership is kept, so signing in again finds it. */
export async function deleteAccount(q: Query, email: string): Promise<void> {
  await deleteBackup(q, email);
  await q(`delete from hw_sessions where email = $1`, [email]);
  await q(`delete from hw_codes where email = $1`, [email]);
}
