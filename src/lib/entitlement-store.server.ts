import '@tanstack/react-start/server-only';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { recordMembership } from './account/account.server';
import { database, hasDatabase } from './account/db.server';

const DATA_DIR = process.env.ENTITLEMENT_DATA_DIR?.trim() || join(process.cwd(), '.data');

type PromoRedemption = { code: string; deviceKey: string; redeemedAt: string };
type StripeGrantRecord = { sessionId: string; expiresAt: string; recordedAt: string };

async function ensureDataDir(): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await readFile(join(DATA_DIR, file), 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/**
 * Without a database, records go to a file where the host allows one. Some hosts, Vercel
 * among them, have no lasting disk. That must not turn away a good code or a paid visitor:
 * the visitor's own device remembers the membership, and Stripe remembers the payment.
 */
async function writeJson(file: string, data: unknown): Promise<void> {
  try {
    await ensureDataDir();
    await writeFile(join(DATA_DIR, file), `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  } catch (err) {
    console.warn(`[store] ${file} not saved:`, err instanceof Error ? err.message : err);
  }
}

export async function isPromoRedeemedOnServer(code: string, deviceKey: string): Promise<boolean> {
  if (hasDatabase()) {
    const q = await database();
    return (await q(`select 1 from hw_promo where code = $1 and device_key = $2`, [code, deviceKey])).length > 0;
  }
  const redemptions = await readJson<PromoRedemption[]>('promo-redemptions.json', []);
  return redemptions.some(r => r.code === code && r.deviceKey === deviceKey);
}

export async function recordPromoRedemption(code: string, deviceKey: string): Promise<void> {
  if (hasDatabase()) {
    const q = await database();
    await q(`insert into hw_promo (code, device_key) values ($1, $2) on conflict do nothing`, [code, deviceKey]);
    return;
  }
  const redemptions = await readJson<PromoRedemption[]>('promo-redemptions.json', []);
  if (redemptions.some(r => r.code === code && r.deviceKey === deviceKey)) return;
  redemptions.push({ code, deviceKey, redeemedAt: new Date().toISOString() });
  await writeJson('promo-redemptions.json', redemptions);
}

export async function recordStripeGrant(
  sessionId: string,
  expiresAt: string,
  email: string | null = null,
): Promise<void> {
  if (hasDatabase()) {
    await recordMembership(await database(), { ref: `stripe:${sessionId}`, email, expiresAt });
    return;
  }
  const grants = await readJson<StripeGrantRecord[]>('stripe-grants.json', []);
  if (grants.some(g => g.sessionId === sessionId)) return;
  grants.push({ sessionId, expiresAt, recordedAt: new Date().toISOString() });
  await writeJson('stripe-grants.json', grants);
}

export async function lookupStripeGrant(sessionId: string): Promise<StripeGrantRecord | null> {
  if (hasDatabase()) {
    const q = await database();
    const [row] = await q<{ expires_at: Date; created_at: Date }>(
      `select expires_at, created_at from hw_members where ref = $1`,
      [`stripe:${sessionId}`],
    );
    return row
      ? { sessionId, expiresAt: new Date(row.expires_at).toISOString(), recordedAt: new Date(row.created_at).toISOString() }
      : null;
  }
  const grants = await readJson<StripeGrantRecord[]>('stripe-grants.json', []);
  return grants.find(g => g.sessionId === sessionId) ?? null;
}
