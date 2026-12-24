import { idbGetJson, idbSetJson } from "./idb";
import {
  isValidPromoFormat,
  normalizePromoCode,
  PROMO_REDEEMED_KEY,
  type PromoDefinition,
  type PromoRedeemResult,
} from "./promoCodes";
import { getOrCreateDeviceKey } from "./deviceKey";
import { redeemPromo as redeemPromoOnServer } from "./promo.functions";
import { PURCHASE_SUCCESS_QUERY, PURCHASE_SUCCESS_VALUE } from "./purchaseConfig";

export const ENTITLEMENT_KEY = "hw-entitlement";
export const STRIPE_REDEEMED_KEY = "hw-stripe-redeemed";
export const ANNUAL_ACCESS_DAYS = 365;

/** Seven days with everything open, once. */
export const TRIAL_DAYS = 7;
/** The one reminder shows from this day on. */
export const TRIAL_REMINDER_DAY = 6;

type WeekTrial = { state: "trial"; plan: "week"; startedAt: string };
/** The old trial, which began again every month. Read only, to move people over. */
type MonthlyTrial = { state: "trial"; plan?: undefined; startedAt: string; trialMonth?: string };
type Lapsed = {
  state: "lapsed";
  plan?: "week";
  trialStartedAt: string;
  lapsedAt: string;
};

export type EntitlementRecord =
  | WeekTrial
  | MonthlyTrial
  | {
      state: "member";
      since: string;
      expiresAt?: string;
      lifetime?: boolean;
      stripeSessionId?: string;
      promoCode?: string;
      /** Came from signing in, and leaves with signing out. */
      account?: boolean;
      /** What this device had before signing in, put back on signing out. */
      before?: WeekTrial | Lapsed;
    }
  | Lapsed;

export type EffectiveEntitlement = "trial" | "member" | "lapsed";

export type EntitlementFeature = "nascimento" | "offices" | "prescriptions" | "fascia";

export function trialDayNumber(startedAt: string, now: Date = new Date()): number {
  const start = new Date(startedAt);
  start.setHours(0, 0, 0, 0);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return Math.floor((today.getTime() - start.getTime()) / 86_400_000) + 1;
}

export function membershipExpiresAt(
  record: Extract<EntitlementRecord, { state: "member" }>,
): Date | null {
  if (record.lifetime) return null;
  if (record.expiresAt) return new Date(record.expiresAt);
  const since = new Date(record.since);
  since.setDate(since.getDate() + ANNUAL_ACCESS_DAYS);
  return since;
}

export function isMembershipExpired(record: EntitlementRecord, now: Date = new Date()): boolean {
  if (record.state !== "member") return false;
  if (record.lifetime) return false;
  const expires = membershipExpiresAt(record);
  if (!expires) return false;
  return now.getTime() >= expires.getTime();
}

export function trialEndsAt(record: { startedAt: string }): Date {
  return new Date(new Date(record.startedAt).getTime() + TRIAL_DAYS * 86_400_000);
}

export function resolveEffectiveState(
  record: EntitlementRecord,
  now: Date = new Date(),
): EffectiveEntitlement {
  if (record.state === "member") {
    return isMembershipExpired(record, now) ? "lapsed" : "member";
  }
  if (record.state === "lapsed") return "lapsed";
  return now.getTime() < trialEndsAt(record).getTime() ? "trial" : "lapsed";
}

export function hasFeature(effective: EffectiveEntitlement, feature: EntitlementFeature): boolean {
  if (effective === "member" || effective === "trial") {
    switch (feature) {
      case "nascimento":
      case "offices":
      case "prescriptions":
      case "fascia":
        return true;
    }
  }
  return false;
}

/** Lapsed users can still browse saved marks (read-only). */
export function canReadFascia(effective: EffectiveEntitlement): boolean {
  return effective === "member" || effective === "trial" || effective === "lapsed";
}

/** One plain line, on the last two days only. */
export function trialFootline(record: EntitlementRecord, now: Date = new Date()): string | null {
  if (record.state !== "trial" || resolveEffectiveState(record, now) !== "trial") return null;
  if (trialDayNumber(record.startedAt, now) < TRIAL_REMINDER_DAY) return null;
  const end = trialEndsAt(record);
  const day =
    end.toDateString() === now.toDateString()
      ? "today"
      : end.toLocaleDateString("en-US", { weekday: "long" });
  return `Your free week ends ${day}.`;
}

export function isLifetimeMember(record: EntitlementRecord | null): boolean {
  return record?.state === "member" && !!record.lifetime;
}

export function formatMembershipExpiry(
  record: EntitlementRecord,
  now: Date = new Date(),
): string | null {
  if (record.state !== "member" || isMembershipExpired(record, now)) return null;
  if (record.lifetime) return "Lifetime access";
  const expires = membershipExpiresAt(record);
  if (!expires) return null;
  return expires.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * What a stored record becomes right now. A device gets one free week, ever. Anyone still
 * on the old monthly trial gets that week starting today, so nothing closes without warning.
 */
export function settle(
  record: EntitlementRecord | null,
  now: Date = new Date(),
): EntitlementRecord {
  const week = (): EntitlementRecord => ({
    state: "trial",
    plan: "week",
    startedAt: now.toISOString(),
  });
  if (!record) return week();
  if (record.state === "member") {
    return isMembershipExpired(record, now)
      ? { state: "lapsed", plan: "week", trialStartedAt: record.since, lapsedAt: now.toISOString() }
      : record;
  }
  if (record.plan !== "week") return week();
  if (record.state === "trial" && resolveEffectiveState(record, now) === "lapsed") {
    return {
      state: "lapsed",
      plan: "week",
      trialStartedAt: record.startedAt,
      lapsedAt: trialEndsAt(record).toISOString(),
    };
  }
  return record;
}

export async function loadEntitlement(now: Date = new Date()): Promise<{
  record: EntitlementRecord;
  effective: EffectiveEntitlement;
}> {
  const stored = await idbGetJson<EntitlementRecord>(ENTITLEMENT_KEY);
  const record = settle(stored, now);
  if (record !== stored) await idbSetJson(ENTITLEMENT_KEY, record);
  return { record, effective: resolveEffectiveState(record, now) };
}

/** Grant annual or lifetime access (checkout or promo). Preserves existing lifetime grants. */
export async function grantMembership(
  now: Date = new Date(),
  opts?: { expiresAt?: string; stripeSessionId?: string; promoCode?: string; lifetime?: boolean },
): Promise<EntitlementRecord> {
  const existing = await idbGetJson<EntitlementRecord>(ENTITLEMENT_KEY);
  if (existing?.state === "member" && existing.lifetime && !opts?.lifetime) {
    return existing;
  }

  const since = now.toISOString();
  const record: EntitlementRecord = opts?.lifetime
    ? {
        state: "member",
        since,
        lifetime: true,
        ...(opts.promoCode ? { promoCode: opts.promoCode } : {}),
      }
    : {
        state: "member",
        since,
        expiresAt: (opts?.expiresAt
          ? new Date(opts.expiresAt)
          : (() => {
              const d = new Date(now);
              d.setDate(d.getDate() + ANNUAL_ACCESS_DAYS);
              return d;
            })()
        ).toISOString(),
        ...(opts?.stripeSessionId ? { stripeSessionId: opts.stripeSessionId } : {}),
        ...(opts?.promoCode ? { promoCode: opts.promoCode } : {}),
      };
  await idbSetJson(ENTITLEMENT_KEY, record);
  return record;
}

/** Opens the membership kept under a signed-in address on this device too. */
export async function applyAccountMembership(
  m: { expiresAt: string | null; lifetime: boolean },
  now: Date = new Date(),
): Promise<boolean> {
  const existing = await idbGetJson<EntitlementRecord>(ENTITLEMENT_KEY);
  if (existing?.state === "member" && !isMembershipExpired(existing, now)) {
    if (existing.lifetime) return false;
    const has = membershipExpiresAt(existing)?.getTime() ?? 0;
    if (!m.lifetime && has >= new Date(m.expiresAt ?? 0).getTime()) return false;
  }
  const was = settle(existing, now);
  const before =
    was.state === "member"
      ? existing?.state === "member"
        ? existing.before
        : undefined
      : (was as WeekTrial | Lapsed);
  const record: EntitlementRecord = {
    state: "member",
    since: now.toISOString(),
    account: true,
    ...(before ? { before } : {}),
    ...(m.lifetime ? { lifetime: true } : { expiresAt: m.expiresAt ?? undefined }),
  };
  await idbSetJson(ENTITLEMENT_KEY, record);
  return true;
}

/** Signing out takes back only what signing in brought. */
export async function clearAccountMembership(now: Date = new Date()): Promise<void> {
  const existing = await idbGetJson<EntitlementRecord>(ENTITLEMENT_KEY);
  if (existing?.state !== "member" || !existing.account) return;
  // Never a second free week for signing out.
  const back: EntitlementRecord = existing.before ?? {
    state: "lapsed",
    plan: "week",
    trialStartedAt: existing.since,
    lapsedAt: now.toISOString(),
  };
  await idbSetJson(ENTITLEMENT_KEY, settle(back, now));
}

async function getRedeemedStripeSessions(): Promise<string[]> {
  return (await idbGetJson<string[]>(STRIPE_REDEEMED_KEY)) ?? [];
}

export async function isStripeSessionRedeemed(sessionId: string): Promise<boolean> {
  const redeemed = await getRedeemedStripeSessions();
  return redeemed.includes(sessionId);
}

async function markStripeSessionRedeemed(sessionId: string): Promise<void> {
  const redeemed = await getRedeemedStripeSessions();
  if (!redeemed.includes(sessionId)) {
    await idbSetJson(STRIPE_REDEEMED_KEY, [...redeemed, sessionId]);
  }
}

/** Apply verified Stripe checkout on this device (once per session id). */
export async function applyStripeCheckout(
  sessionId: string,
  expiresAt: string,
  now: Date = new Date(),
): Promise<EntitlementRecord> {
  if (await isStripeSessionRedeemed(sessionId)) {
    const { record } = await loadEntitlement(now);
    return record;
  }
  const record = await grantMembership(now, { expiresAt, stripeSessionId: sessionId });
  await markStripeSessionRedeemed(sessionId);
  return record;
}

async function getRedeemedPromos(): Promise<string[]> {
  return (await idbGetJson<string[]>(PROMO_REDEEMED_KEY)) ?? [];
}

async function markPromoRedeemed(code: string): Promise<void> {
  const redeemed = await getRedeemedPromos();
  if (!redeemed.includes(code)) {
    await idbSetJson(PROMO_REDEEMED_KEY, [...redeemed, code]);
  }
}

export async function redeemPromoCode(
  raw: string,
  now: Date = new Date(),
  fromLink = false,
): Promise<PromoRedeemResult> {
  const code = normalizePromoCode(raw);
  if (!isValidPromoFormat(code)) {
    return { ok: false, reason: "invalid" };
  }

  const redeemed = await getRedeemedPromos();
  if (redeemed.includes(code)) {
    return { ok: false, reason: "already_redeemed" };
  }

  const deviceKey = await getOrCreateDeviceKey();
  let serverResult;
  try {
    serverResult = await redeemPromoOnServer({ data: { code, deviceKey, fromLink } });
  } catch {
    return { ok: false, reason: "server_error" };
  }

  if (!serverResult.ok) {
    if (serverResult.reason === "already_redeemed") {
      await markPromoRedeemed(code);
    }
    return {
      ok: false,
      reason: serverResult.reason === "already_redeemed" ? "already_redeemed" : serverResult.reason,
    };
  }

  const definition: PromoDefinition = {
    grant: serverResult.grant,
    days: serverResult.grant === "annual" ? ANNUAL_ACCESS_DAYS : undefined,
    label: serverResult.label,
    shareable: serverResult.shareable,
  };

  if (serverResult.grant === "lifetime") {
    await grantMembership(now, { lifetime: true, promoCode: code });
  } else {
    await grantMembership(now, {
      expiresAt: serverResult.expiresAt,
      promoCode: code,
    });
  }

  await markPromoRedeemed(code);
  return { ok: true, code, definition };
}

export function parsePurchaseSessionId(search: string): string | null {
  const params = new URLSearchParams(search);
  const sessionId = params.get("session_id")?.trim();
  return sessionId && sessionId.startsWith("cs_") ? sessionId : null;
}

export function parsePurchaseReturn(search: string): "success" | null {
  const params = new URLSearchParams(search);
  return params.get(PURCHASE_SUCCESS_QUERY) === PURCHASE_SUCCESS_VALUE ? "success" : null;
}

export function stripPurchaseReturnParams(search: string): string {
  const params = new URLSearchParams(search);
  params.delete(PURCHASE_SUCCESS_QUERY);
  params.delete("session_id");
  const next = params.toString();
  return next ? `?${next}` : "";
}
