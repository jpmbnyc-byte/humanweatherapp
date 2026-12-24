import { WeatherState, Pathway } from '../types';

export const WEATHER_STATES: WeatherState[] = [
  {
    id: 'sympathetic_heat_dome',
    title: 'Heat Dome',
    subtitle: 'Running hot. Lit and scanning.',
    description: 'It is running hot in here. Everything is lit at once and nothing will sit down. There is no need to force it cool. Notice the heat. It is real.',
    breathPattern: { inhale: 4, holdIn: 0, exhale: 7, holdOut: 0 },
    fieldNote: 'Marks high, around the chest and head.',
    respiratoryRatio: '1:1.75',
    guidanceText: 'You are allowed to be this awake. Let the breath out take longer than the breath in, the way a kettle comes off the boil.'
  },
  {
    id: 'scattered_atmospheric_drift',
    title: 'Scattered Atmospheric Drift',
    subtitle: 'Many signals, none connected.',
    description: 'Attention is in several places. You are here, and some of you is elsewhere, drifting from one small thing to the next.',
    breathPattern: { inhale: 4, holdIn: 0, exhale: 4, holdOut: 0 },
    fieldNote: 'Marks far apart from each other.',
    respiratoryRatio: '1:1',
    guidanceText: 'Let each breath in match the breath out. Feel the air at the edge of the nose. The rest can drift.'
  },
  {
    id: 'high_resonant_thermal_coherence',
    title: 'Thermal Coherence',
    subtitle: 'Warm and gathered.',
    description: 'You are centered. The line between watching and doing has gone soft. Warm air, no wind.',
    breathPattern: { inhale: 6, holdIn: 0, exhale: 8, holdOut: 0 },
    fieldNote: 'Marks close together, near the middle.',
    respiratoryRatio: '1:1.33',
    guidanceText: 'There is nothing to fix here. Breathe in for six and out for eight, or do not count at all.'
  },
  {
    id: 'dewpoint_restorative_slumber',
    title: 'Dewpoint',
    subtitle: 'Heavy and settling.',
    description: 'The day is settling low. Shoulders come down and the weight finds the chair.',
    breathPattern: { inhale: 5, holdIn: 0, exhale: 5, holdOut: 0 },
    fieldNote: 'Marks low, around the pelvis.',
    respiratoryRatio: '1:1',
    guidanceText: 'Let whatever is under you hold you. Five in, five out, as slowly as you like.'
  },
  {
    id: 'vaporous_resonance_drift',
    title: 'Resonance Drift',
    subtitle: 'Neither hot nor heavy.',
    description: 'You are at neutral. Not running, not sinking. A quiet, thin fog with room in it.',
    breathPattern: { inhale: 5, holdIn: 0, exhale: 6, holdOut: 0 },
    fieldNote: 'Marks spread evenly.',
    respiratoryRatio: '1:1.2',
    guidanceText: 'Look around without deciding anything. Five in, six out.'
  },
  {
    id: 'autonomic_stillness',
    title: 'Stillness',
    subtitle: 'No signal. Inactive field. The beginning, not an absence.',
    description: 'The field is clean, quiet and unwritten. Stillness is not a void. It is the page before the first line.',
    breathPattern: { inhale: 5, holdIn: 0, exhale: 5, holdOut: 0 },
    fieldNote: 'No marks yet.',
    respiratoryRatio: '1:1',
    guidanceText: 'There is no weather here because you have not marked any. When you are ready, touch or drag across the grid.'
  },
  {
    id: 'frontal_tension_headache',
    title: 'Pressure Front',
    subtitle: 'Pressure at the temples.',
    description: 'The marks gather at the forehead and temples, where a long day tends to collect.',
    breathPattern: { inhale: 4, holdIn: 0, exhale: 8, holdOut: 0 },
    fieldNote: 'Marks across the forehead and temples.',
    respiratoryRatio: '1:2',
    guidanceText: 'Dim the light if you can. Let each breath out run long, and let the jaw go with it. If a headache is sudden, severe or keeps coming back, that is one for a doctor.'
  },
  {
    id: 'sleep_debt_drift',
    title: 'Sleep Debt Drift',
    subtitle: 'Under-rested. Mind racing behind tired eyes.',
    description: 'You did not sleep enough and the day began anyway. Eyes heavy, mind still talking.',
    breathPattern: { inhale: 4, holdIn: 0, exhale: 6, holdOut: 0 },
    fieldNote: 'You chose this one: a short night.',
    respiratoryRatio: '1:1.5',
    guidanceText: 'You are not failing. You are tired. Let the evening come early.'
  },
  {
    id: 'cognitive_morning_fog',
    title: 'Morning Fog',
    subtitle: 'Slow thinking. Attention won\'t quite land.',
    description: 'Not a storm, only a dull veil between you and the thing in front of you. Everything sits one step farther away than it should.',
    breathPattern: { inhale: 4, holdIn: 0, exhale: 4, holdOut: 0 },
    fieldNote: 'You chose this one: slow to gather.',
    respiratoryRatio: '1:1',
    guidanceText: 'Match each breath in to each breath out until something comes clear. It does not have to be forced.'
  },
  {
    id: 'barometric_rainy_grey',
    title: 'Rainy Grey',
    subtitle: 'Low light. Heavy air. Grey outside, grey inside.',
    description: 'The weather has come inside. Low cloud, little light, and energy spread thin like rain on glass.',
    breathPattern: { inhale: 5, holdIn: 0, exhale: 6, holdOut: 0 },
    fieldNote: 'You chose this one: a grey day.',
    respiratoryRatio: '1:1.2',
    guidanceText: 'You are not lazy. The sky is dim. Stand near a window, or walk to the corner and back.'
  }
];

export const PATHWAYS: Pathway[] = [
  {
    id: 'high_anxiety',
    name: 'Running Hot',
    description: 'Tight chest, fast heart, heat in the head.',
    cells: [[0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [2, 4]]
  },
  {
    id: 'deep_rest',
    name: 'Deep Rest',
    description: 'Low and heavy, shoulders down.',
    cells: [[6, 3], [6, 4], [7, 2], [7, 3], [7, 4], [7, 5], [5, 3], [5, 4]]
  },
  {
    id: 'flow_state',
    name: 'Flow',
    description: 'Even and gathered around the middle.',
    cells: [[3, 3], [3, 4], [4, 3], [4, 4], [2, 3], [2, 4], [5, 3], [5, 4], [3, 2], [3, 5], [4, 2], [4, 5]]
  },
  {
    id: 'scattered',
    name: 'Scattered',
    description: 'Fragmented focus with points of tension scattered in isolation.',
    cells: [[0, 1], [1, 6], [3, 0], [4, 7], [6, 1], [7, 5]]
  },
  {
    id: 'overdrive',
    name: 'Overdrive',
    description: 'Everything lit at once, up high.',
    cells: [
      [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7],
      [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [2, 3], [2, 4]
    ]
  },
  {
    id: 'headache',
    name: 'Pressure',
    description: 'At the temples, the forehead or the base of the skull.',
    cells: [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5]]
  },
  {
    id: 'poor_sleep',
    name: 'Poor Sleep',
    description: 'Racing mind, shallow rest, morning heaviness.',
    cells: [[0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [2, 4]]
  },
  {
    id: 'mental_fog',
    name: 'Mental Fog',
    description: 'Slow thinking, dull focus, hard to land on a task.',
    cells: [[1, 1], [1, 2], [2, 3], [2, 4], [2, 5], [3, 2], [3, 3], [3, 4]]
  },
  {
    id: 'rainy_day',
    name: 'Rainy Day',
    description: 'Grey outside, low energy, barometric heaviness.',
    cells: [[2, 2], [2, 3], [2, 4], [2, 5], [3, 2], [3, 3], [3, 4], [3, 5], [4, 2], [4, 3], [4, 4], [4, 5]]
  }
];
