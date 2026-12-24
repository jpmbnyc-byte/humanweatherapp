import {
  hasFeature,
  resolveEffectiveState,
  TRIAL_DAYS,
  TRIAL_REMINDER_DAY,
  trialDayNumber,
  trialFootline,
  type EffectiveEntitlement,
  type EntitlementRecord,
} from '../entitlement';

/** Harness §8.1 reverse trial: seven days with everything open, then the free rooms stay free. */
export const REVERSE_TRIAL_DAYS = TRIAL_DAYS;
export const TRIAL_FOOTLINE_START_DAY = TRIAL_REMINDER_DAY;

export type TierGateSnapshot = {
  effective: EffectiveEntitlement;
  trialDay: number | null;
  showHarnessFootline: boolean;
  harnessFootline: string | null;
  withinReverseTrial: boolean;
};

export function tierGateSnapshot(
  record: EntitlementRecord,
  now: Date = new Date(),
): TierGateSnapshot {
  const effective = resolveEffectiveState(record, now);
  const trialDay =
    record.state === 'trial' ? trialDayNumber(record.startedAt, now) : null;

  const withinReverseTrial =
    record.state === 'trial' &&
    trialDay != null &&
    trialDay >= 1 &&
    trialDay <= REVERSE_TRIAL_DAYS;

  const showHarnessFootline =
    withinReverseTrial &&
    trialDay != null &&
    trialDay >= TRIAL_FOOTLINE_START_DAY;

  const harnessFootline = trialFootline(record, now);

  return {
    effective,
    trialDay,
    showHarnessFootline,
    harnessFootline,
    withinReverseTrial,
  };
}

export function harnessMemberFeatures(
  record: EntitlementRecord,
  feature: Parameters<typeof hasFeature>[1],
  now?: Date,
): boolean {
  return hasFeature(resolveEffectiveState(record, now), feature);
}
