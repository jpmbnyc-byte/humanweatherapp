import type { WeatherState } from '../types';

/** Initial canvas state — keep tiny so App.tsx avoids importing full somatic data. */
export const DEFAULT_WEATHER: WeatherState = {
  id: 'autonomic_stillness',
  title: 'Stillness',
  subtitle: 'No signal. Inactive field. The beginning, not an absence.',
  description:
    'The field is clean, quiet and unwritten. Stillness is not a void. It is the page before the first line.',
  breathPattern: { inhale: 5, holdIn: 0, exhale: 5, holdOut: 0 },
  fieldNote: 'No marks yet.',
  respiratoryRatio: '1:1',
  guidanceText:
    'There is no weather here because you have not marked any. When you are ready, touch or drag across the grid.',
};
