import '@tanstack/react-start/server-only';
import Stripe from 'stripe';
import { ANNUAL_ACCESS_DAYS } from './entitlement';

export type StripeVerifyResult =
  | { verified: true; expiresAt: string; sessionId: string; email: string | null }
  | { verified: false; reason: string };

function readServerEnv(key: string): string | undefined {
  if (typeof process !== 'undefined' && process.env?.[key]) {
    return process.env[key]?.trim();
  }
  return undefined;
}

export function getStripeSecretKey(): string | undefined {
  return readServerEnv('STRIPE_SECRET_KEY');
}

export function getStripeWebhookSecret(): string | undefined {
  return readServerEnv('STRIPE_WEBHOOK_SECRET');
}

export function getStripeAnnualAmountCents(): number {
  const raw = readServerEnv('STRIPE_ANNUAL_AMOUNT_CENTS');
  const n = raw ? Number(raw) : 6000;
  return Number.isFinite(n) && n > 0 ? n : 6000;
}

function getStripeClient(): Stripe {
  const key = getStripeSecretKey();
  if (!key) throw new Error('STRIPE_SECRET_KEY is not configured');
  return new Stripe(key);
}

export async function verifyStripeCheckoutSession(sessionId: string): Promise<StripeVerifyResult> {
  if (!sessionId.startsWith('cs_')) {
    return { verified: false, reason: 'invalid_session_id' };
  }

  const stripe = getStripeClient();
  const session = await stripe.checkout.sessions.retrieve(sessionId);

  if (session.payment_status !== 'paid') {
    return { verified: false, reason: 'payment_not_completed' };
  }

  if (session.mode === 'subscription') {
    return { verified: false, reason: 'subscription_not_allowed' };
  }

  if (!isAnnualPayment(session)) {
    return { verified: false, reason: 'amount_mismatch' };
  }

  return {
    verified: true,
    expiresAt: annualExpiry(session),
    sessionId: session.id,
    email: session.customer_details?.email?.trim().toLowerCase() ?? null,
  };
}

/** A year from the day it was paid, however late it is looked up. */
export function annualExpiry(session: Pick<Stripe.Checkout.Session, 'created'>): string {
  const expires = new Date(session.created * 1000);
  expires.setDate(expires.getDate() + ANNUAL_ACCESS_DAYS);
  return expires.toISOString();
}

export function isAnnualPayment(
  session: Pick<Stripe.Checkout.Session, 'payment_status' | 'mode' | 'amount_total'>,
): boolean {
  return (
    session.payment_status === 'paid' &&
    session.mode === 'payment' &&
    (session.amount_total ?? 0) >= getStripeAnnualAmountCents()
  );
}

/** Every annual payment made with an email address. This is how earlier members get back in. */
export async function findPaidSessions(email: string): Promise<{ ref: string; expiresAt: string }[]> {
  const stripe = getStripeClient();
  const out: { ref: string; expiresAt: string }[] = [];
  for await (const session of stripe.checkout.sessions.list({ customer_details: { email }, limit: 100 })) {
    if (isAnnualPayment(session)) out.push({ ref: `stripe:${session.id}`, expiresAt: annualExpiry(session) });
    if (out.length >= 50) break;
  }
  return out;
}

export async function constructStripeWebhookEvent(
  payload: string,
  signature: string,
): Promise<Stripe.Event> {
  const secret = getStripeWebhookSecret();
  if (!secret) throw new Error('STRIPE_WEBHOOK_SECRET is not configured');
  const stripe = getStripeClient();
  return stripe.webhooks.constructEvent(payload, signature, secret);
}
