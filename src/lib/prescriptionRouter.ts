import type { PrescriptionFocus } from './prescriptionFocus';

export type PrescriptionTarget = 'shinrin' | 'breath' | 'therapy' | 'tender' | 'clear';

export type Prescription = {
  target: PrescriptionTarget;
  label: string;
  reason: string;
  /** Deep-link into a specific modality card when the user opens the prescription. */
  focus?: PrescriptionFocus;
  clearMessage?: string;
};

const PRESCRIPTIONS: Record<string, Prescription> = {
  sympathetic_heat_dome: {
    target: 'shinrin',
    label: 'Broadleaf Walk',
    reason: 'Running hot, up high. Trees and an easy pace.',
    focus: { shinrinProtocolId: 'high_stress' },
  },
  scattered_atmospheric_drift: {
    target: 'breath',
    label: 'Equal breath',
    reason: 'Marks far apart. One matched breath at a time.',
  },
  high_resonant_thermal_coherence: {
    target: 'clear',
    label: 'Clear sky',
    reason: 'Warm and gathered. Leave it alone.',
    clearMessage: 'Your sky is clear. Go live under it.',
  },
  dewpoint_restorative_slumber: {
    target: 'therapy',
    label: 'Light · Violet',
    reason: 'Heavy and low. A dim violet room for the end of the day.',
    focus: { lightModeId: 'deep_violet' },
  },
  vaporous_resonance_drift: {
    target: 'tender',
    label: 'The Tender',
    reason: 'Quiet, with room in it. A good time to write or be read to.',
  },
  autonomic_stillness: {
    target: 'clear',
    label: 'Clear sky',
    reason: 'Nothing marked yet.',
    clearMessage: 'Your sky is clear. Go live under it.',
  },
  frontal_tension_headache: {
    target: 'shinrin',
    label: 'Broadleaf Walk',
    reason: 'Pressure at the temples. Cool air and shade.',
    focus: { shinrinProtocolId: 'high_stress' },
  },
  sleep_debt_drift: {
    target: 'shinrin',
    label: 'Late Light Walk',
    reason: 'A short night. Go out in the late light instead of the late screen.',
    focus: { shinrinProtocolId: 'sleep_disruption' },
  },
  cognitive_morning_fog: {
    target: 'therapy',
    label: 'Aura & Tones · 10 Hz',
    reason: 'Slow to gather. An even pulse to sit with.',
    focus: { frequencyId: 'alpha' },
  },
  barometric_rainy_grey: {
    target: 'therapy',
    label: 'Light · Yellow',
    reason: 'A grey day. The brightest color we have.',
    focus: { lightModeId: 'bright_yellow' },
  },
};

export function routePrescription(weatherId: string): Prescription {
  return (
    PRESCRIPTIONS[weatherId] ?? {
      target: 'breath',
      label: 'Extended breath',
      reason: 'A longer breath out, for as long as you like.',
    }
  );
}

export type AppTab = 'somatic' | 'therapy' | 'rhythms' | 'tender';

export function prescriptionTab(target: PrescriptionTarget): AppTab | null {
  switch (target) {
    case 'shinrin':
      return 'rhythms';
    case 'breath':
      return 'somatic';
    case 'therapy':
      return 'therapy';
    case 'tender':
      return 'tender';
    case 'clear':
      return null;
  }
}
