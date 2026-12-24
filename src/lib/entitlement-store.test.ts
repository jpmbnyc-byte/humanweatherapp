import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@tanstack/react-start/server-only', () => ({}));

describe('a host with no lasting disk', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubEnv('DATABASE_URL', '');
    vi.stubEnv('ENTITLEMENT_DATA_DIR', '/dev/null/nowhere');
    vi.stubEnv('PROMO_CODES_JSON', '{"TESTYEAR1":{"grant":"annual","shareable":true},"TESTOWNER1":{"grant":"lifetime"}}');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('still accepts a good code, and still refuses a wrong one', async () => {
    const { redeemPromoOnServer } = await import('./promo.server');
    expect(await redeemPromoOnServer('TESTYEAR1', 'd')).toMatchObject({ ok: true, grant: 'annual' });
    expect(await redeemPromoOnServer('TESTOWNER1', 'd')).toMatchObject({ ok: true, grant: 'lifetime' });
    expect(await redeemPromoOnServer('TESTWRONG1', 'd')).toEqual({ ok: false, reason: 'unknown' });
  });

  it('does not fail a paid checkout notice', async () => {
    const { recordStripeGrant } = await import('./entitlement-store.server');
    await expect(recordStripeGrant('cs_test', new Date().toISOString())).resolves.toBeUndefined();
  });
});
