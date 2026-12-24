import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@tanstack/react-start/server-only', () => ({}));
vi.mock('./entitlement-store.server', () => ({
  isPromoRedeemedOnServer: async () => false,
  recordPromoRedemption: async () => {},
}));

import { redeemPromoOnServer } from './promo.server';

const SET = JSON.stringify({
  GIFTYEAR1: { grant: 'annual', days: 365, label: 'A year', shareable: true },
  OWNERTEST9: { grant: 'lifetime', label: 'Owner' },
});

describe('free-access codes', () => {
  const before = process.env.PROMO_CODES_JSON;
  beforeEach(() => {
    process.env.PROMO_CODES_JSON = SET;
  });
  afterEach(() => {
    if (before === undefined) delete process.env.PROMO_CODES_JSON;
    else process.env.PROMO_CODES_JSON = before;
  });

  it('accepts nothing when the server setting is empty', async () => {
    delete process.env.PROMO_CODES_JSON;
    expect(await redeemPromoOnServer('GIFTYEAR1', 'd')).toEqual({ ok: false, reason: 'unknown' });
  });

  it('accepts nothing when the server setting is broken', async () => {
    process.env.PROMO_CODES_JSON = '{nope';
    expect(await redeemPromoOnServer('GIFTYEAR1', 'd')).toEqual({ ok: false, reason: 'unknown' });
  });

  it('accepts a code from the server setting', async () => {
    expect(await redeemPromoOnServer('gift year 1', 'd')).toMatchObject({ ok: true, grant: 'annual' });
  });

  it('does not let a share link carry an owner code', async () => {
    expect(await redeemPromoOnServer('OWNERTEST9', 'd', true)).toEqual({ ok: false, reason: 'unknown' });
    expect(await redeemPromoOnServer('OWNERTEST9', 'd')).toMatchObject({ ok: true, grant: 'lifetime' });
  });
});
