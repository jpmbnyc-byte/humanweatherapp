import { FrequencyTone, LightMode, ClassicalPiece, ShinrinYokuProtocol, SolarProtocol } from './types';

export const FREQUENCY_TONES: FrequencyTone[] = [
  {
    id: 'delta',
    name: 'Delta · 2.5 Hz',
    hz: 2.5,
    type: 'binaural',
    subtitle: 'Low and slow.',
    description: 'The slowest pulse here. A low hum for late at night.',
    color: '#34495e'
  },
  {
    id: 'theta',
    name: 'Theta · 6 Hz',
    hz: 6,
    type: 'binaural',
    subtitle: 'Drifting.',
    description: 'A slow pulse, close to the pace of dozing off in a chair.',
    color: '#8e44ad'
  },
  {
    id: 'alpha',
    name: 'Alpha · 10 Hz',
    hz: 10,
    type: 'binaural',
    subtitle: 'Awake and unhurried.',
    description: 'An even pulse for sitting still with your eyes closed.',
    color: '#2980b9'
  },
  {
    id: 'beta',
    name: 'Beta · 20 Hz',
    hz: 20,
    type: 'binaural',
    subtitle: 'Quick.',
    description: 'A faster pulse. It keeps company with work.',
    color: '#16a085'
  },
  {
    id: 'solfeggio_528',
    name: '528 Hz — The Love Tone',
    hz: 528,
    type: 'solfeggio',
    subtitle: 'Bright and steady.',
    description: 'A single clear tone, near the C above middle C.',
    color: '#c0392b'
  },
  {
    id: 'solfeggio_432',
    name: '432 Hz — Earth Frequency',
    hz: 432,
    type: 'solfeggio',
    subtitle: 'A, tuned a little low.',
    description: 'The note orchestras tune to, set slightly under the usual pitch.',
    color: '#27ae60'
  },
  {
    id: 'solfeggio_396',
    name: '396 Hz — Low G',
    hz: 396,
    type: 'solfeggio',
    subtitle: 'Close to the ground.',
    description: 'A plain, low tone to hum along with.',
    color: '#d35400'
  },
  {
    id: 'solfeggio_639',
    name: '639 Hz — High E',
    hz: 639,
    type: 'solfeggio',
    subtitle: 'Thin and clear.',
    description: 'The highest tone here. Good with the window open.',
    color: '#e74c3c'
  }
];

export const LIGHT_MODES: LightMode[] = [
  {
    id: 'amber_orange',
    name: 'Amber Orange',
    label: 'Dawn',
    description: 'The color of the first half hour of sun.',
    hex: '#e59866',
    glowClass: 'shadow-[0_0_80px_rgba(229,152,102,0.4)]',
    pulseSpeed: 7,
    benefits: 'A slow orange wash for the start of the day.'
  },
  {
    id: 'bright_yellow',
    name: 'Bright Yellow',
    label: 'Solar',
    description: 'Noon, indoors.',
    hex: '#f4d03f',
    glowClass: 'shadow-[0_0_80px_rgba(244,208,63,0.4)]',
    pulseSpeed: 5,
    benefits: 'The brightest wash here, for a grey afternoon.'
  },
  {
    id: 'deep_crimson',
    name: 'Deep Crimson',
    label: 'Rose',
    description: 'Warm, low and red.',
    hex: '#c0392b',
    glowClass: 'shadow-[0_0_80px_rgba(192,57,43,0.4)]',
    pulseSpeed: 8,
    benefits: 'A dim red room, like light through closed eyelids.'
  },
  {
    id: 'electric_cobalt',
    name: 'Electric Cobalt',
    label: 'Blue',
    description: 'The sky just after rain.',
    hex: '#2471a3',
    glowClass: 'shadow-[0_0_80px_rgba(36,113,163,0.4)]',
    pulseSpeed: 6,
    benefits: 'A cool, clear blue. Better in the morning than at bedtime.'
  },
  {
    id: 'deep_violet',
    name: 'Deep Violet',
    label: 'Indigo',
    description: 'The last color before dark.',
    hex: '#5b2c6f',
    glowClass: 'shadow-[0_0_80px_rgba(91,44,111,0.4)]',
    pulseSpeed: 9,
    benefits: 'A dim violet wash for the end of the evening.'
  },
  {
    id: 'forest_green',
    name: 'Forest Green',
    label: 'Emerald',
    description: 'Light through leaves.',
    hex: '#1e8449',
    glowClass: 'shadow-[0_0_80px_rgba(30,132,73,0.4)]',
    pulseSpeed: 8,
    benefits: 'A soft green, for days with no trees in them.'
  }
];

export const CLASSICAL_PIECES: ClassicalPiece[] = [
  {
    id: 'clair_de_lune',
    title: 'Clair de Lune',
    composer: 'Claude Debussy',
    weatherState: 'Dewpoint',
    description: 'For heavy, quiet states. The boundary between listening and being goes soft.',
    ambientFrequency: 220,
    carrierFrequency: 222.5,
    explanation: 'Debussy keeps loosening the beat, so the piece never quite arrives anywhere. It drifts, and you can drift with it.'
  },
  {
    id: 'air_on_g_string',
    title: 'Air on the G String',
    composer: 'Johann Sebastian Bach',
    weatherState: 'Resonance Drift',
    description: 'For Equilibrium states. Mathematical cathedrals. Sit inside one.',
    ambientFrequency: 147,
    carrierFrequency: 153,
    explanation: 'The bass walks at one even pace from the first bar to the last. Everything above it takes its time.'
  },
  {
    id: 'gymnopedie_1',
    title: 'Gymnopédie No. 1',
    composer: 'Erik Satie',
    weatherState: 'Scattered Atmospheric Drift',
    description: 'For Scattered states. The space between notes is also music.',
    ambientFrequency: 146,
    carrierFrequency: 152,
    explanation: 'Satie leaves room between the chords. Some of the piece happens in the gaps.'
  },
  {
    id: 'moonlight_sonata',
    title: 'Moonlight Sonata Mvt. I',
    composer: 'Ludwig van Beethoven',
    weatherState: 'Stillness',
    description: 'For Night mode. Sounds like it was written from inside.',
    ambientFrequency: 130,
    carrierFrequency: 132.5,
    explanation: 'Three notes turn over and over under a melody that hardly moves. It is written to be played very quietly.'
  },
  {
    id: 'nocturne_chopin',
    title: 'Nocturne Op. 9 No. 2',
    composer: 'Frédéric Chopin',
    weatherState: 'Thermal Coherence',
    description: 'For Flow State. A conversation with himself. Let it be one with you.',
    ambientFrequency: 131,
    carrierFrequency: 137,
    explanation: 'The left hand keeps time while the right hand bends it. Chopin asks the player to breathe with the line.'
  },
  {
    id: 'spiegel_im_spiegel',
    title: 'Spiegel im Spiegel',
    composer: 'Arvo Pärt',
    weatherState: 'All States',
    description: 'For all states. Mirror in the mirror. What silence sounds like when it has courage.',
    ambientFrequency: 110,
    carrierFrequency: 111.5,
    explanation: 'A piano climbs three notes at a time while one string line rises and falls by a step. Nothing in it surprises you.'
  }
];

export const SHINRIN_YOKU_PROTOCOLS: ShinrinYokuProtocol[] = [
  {
    id: 'high_stress',
    number: 'Walk 01',
    title: 'Broadleaf Walk',
    dose: 'Two hours, twice a week',
    description: 'Oak and birch, at an easy pace.'
  },
  {
    id: 'high_blood_pressure',
    number: 'Walk 02',
    title: 'Evergreen Week',
    dose: 'Seven days, if you have them',
    description: 'Pine, fir and long shadows. The slowest of the walks.'
  },
  {
    id: 'sleep_disruption',
    number: 'Walk 03',
    title: 'Late Light Walk',
    dose: 'Two hours, late afternoon',
    description: 'The Japanese word komorebi means sunlight coming through leaves. This walk goes looking for it.'
  },
  {
    id: 'immune_support',
    number: 'Walk 04',
    title: 'Cedar Camp',
    dose: 'Three days, two nights',
    description: 'A camp among cedars, waking and sleeping with the light.'
  },
  {
    id: 'low_mood',
    number: 'Walk 05',
    title: 'Twenty Minutes Outside',
    dose: 'Twenty minutes, any day',
    description: 'The shortest walk. Sit where you can see soil and branches.'
  },
  {
    id: 'blood_sugar',
    number: 'Walk 06',
    title: 'Mixed Grove Walk',
    dose: 'Two hours, twice a week',
    description: 'A steady, talking-pace walk through mixed trees.'
  }
];

export const SOLAR_PROTOCOLS: SolarProtocol[] = [
  {
    id: 'uv_b',
    title: 'Midday',
    description: 'The sun at its highest. Shade, a hat and sunscreen belong here.',
    duration: 'A few minutes',
    rayType: 'High sun',
    timeOfDay: 'Midday'
  },
  {
    id: 'uv_a',
    title: 'Morning',
    description: 'The first low sun of the day.',
    duration: 'Fifteen to thirty minutes',
    rayType: 'Low, cool light',
    timeOfDay: 'First hour after sunrise'
  },
  {
    id: 'visible_light',
    title: 'Daylight',
    description: 'Ordinary daylight, outdoors or beside a window.',
    duration: 'Any part of the day',
    rayType: 'Daylight',
    timeOfDay: 'Throughout the day'
  },
  {
    id: 'red_light',
    title: 'Red Edge',
    description: 'The red at both ends of the day.',
    duration: 'Ten to twenty minutes',
    rayType: 'Red light',
    timeOfDay: 'Sunrise and sunset'
  },
  {
    id: 'near_infrared',
    title: 'Afternoon Warmth',
    description: 'The warm, slanting part of the afternoon.',
    duration: 'Twenty to forty minutes',
    rayType: 'Warm light',
    timeOfDay: 'Afternoon'
  },
  {
    id: 'the_dawn_protocol',
    title: 'Dawn',
    description: 'The first half hour, when the light changes fastest.',
    duration: 'First thirty minutes',
    rayType: 'First light',
    timeOfDay: 'Sunrise'
  }
];
