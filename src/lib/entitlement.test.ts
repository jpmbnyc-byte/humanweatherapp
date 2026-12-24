import { describe, expect, it } from 'vitest';
import {
  ANNUAL_ACCESS_DAYS,
  canReadFascia,
  hasFeature,
  isMembershipExpired,
  resolveEffectiveState,
  settle,
  trialFootline,
  type EntitlementRecord,
} from './entitlement';

describe('resolveEffectiveState', () => {
  const now = new Date('2026-08-15T12:00:00');

  it('returns member for active annual membership', () => {
    const record: EntitlementRecord = {
      state: 'member',
      since: '2026-01-01T00:00:00.000Z',
      expiresAt: '2027-01-01T00:00:00.000Z',
    };
    expect(resolveEffectiveState(record, now)).toBe('member');
  });

  it('returns lapsed for expired membership', () => {
    const record: EntitlementRecord = {
      state: 'member',
      since: '2025-01-01T00:00:00.000Z',
      expiresAt: '2026-01-01T00:00:00.000Z',
    };
    expect(resolveEffectiveState(record, now)).toBe('lapsed');
    expect(isMembershipExpired(record, now)).toBe(true);
  });

  it('lifetime membership never expires', () => {
    const record: EntitlementRecord = {
      state: 'member',
      since: '2020-01-01T00:00:00.000Z',
      lifetime: true,
    };
    expect(resolveEffectiveState(record, now)).toBe('member');
    expect(isMembershipExpired(record, now)).toBe(false);
  });
});

describe('hasFeature and canReadFascia', () => {
  it('grants features during trial and member', () => {
    expect(hasFeature('trial', 'fascia')).toBe(true);
    expect(hasFeature('member', 'nascimento')).toBe(true);
  });

  it('blocks write features when lapsed', () => {
    expect(hasFeature('lapsed', 'fascia')).toBe(false);
    expect(hasFeature('lapsed', 'offices')).toBe(false);
  });

  it('allows read-only fascia when lapsed', () => {
    expect(canReadFascia('lapsed')).toBe(true);
    expect(canReadFascia('trial')).toBe(true);
  });
});

describe('the free week', () => {
  const start = new Date('2026-08-03T09:00:00');
  const on = (day: number, hour = 9) => new Date(2026, 7, 2 + day, hour);
  const trial: EntitlementRecord = { state: 'trial', plan: 'week', startedAt: start.toISOString() };

  it('begins on the first visit', () => {
    expect(settle(null, start)).toEqual(trial);
  });

  it('is open for seven full days, then closes', () => {
    expect(resolveEffectiveState(trial, on(7, 23))).toBe('trial');
    expect(resolveEffectiveState(trial, on(8, 8))).toBe('trial');
    expect(resolveEffectiveState(trial, on(8, 10))).toBe('lapsed');
  });

  it('never begins again, next month or next year', () => {
    const over = settle(trial, on(9));
    expect(over.state).toBe('lapsed');
    expect(settle(over, new Date('2026-09-01T09:00:00'))).toBe(over);
    expect(settle(over, new Date('2028-01-01T09:00:00'))).toBe(over);
  });

  it('gives people on the old monthly trial one week from today', () => {
    const now = new Date('2026-12-26T09:00:00');
    const week = { state: 'trial', plan: 'week', startedAt: now.toISOString() };
    expect(settle({ state: 'trial', startedAt: '2026-08-01T00:00:00Z', trialMonth: '2026-12' }, now)).toEqual(week);
    expect(settle({ state: 'lapsed', trialStartedAt: '2026-08-01T00:00:00Z', lapsedAt: '2026-12-01T00:00:00Z' }, now)).toEqual(week);
  });

  it('leaves members alone, and gives no free week when a year runs out', () => {
    const member: EntitlementRecord = { state: 'member', since: '2026-01-01T00:00:00Z', expiresAt: '2027-01-01T00:00:00Z' };
    expect(settle(member, start)).toBe(member);
    expect(settle(member, new Date('2027-02-01T00:00:00Z')).state).toBe('lapsed');
  });

  it('says one line, on the last two days only', () => {
    expect(trialFootline(trial, on(5))).toBeNull();
    expect(trialFootline(trial, on(6))).toBe('Your free week ends Monday.');
    expect(trialFootline(trial, on(8, 8))).toBe('Your free week ends today.');
    expect(trialFootline(trial, on(9))).toBeNull();
  });
});

describe('ANNUAL_ACCESS_DAYS', () => {
  it('is one year', () => {
    expect(ANNUAL_ACCESS_DAYS).toBe(365);
  });
});
