import { formatMs } from './dynamics';
import { formatFrequency } from './format';
import { LedMode } from './knobLeds';
import { Changes } from './muteState';

/** Numbers of the mixer in `f.N.fxtype` */
export const REVERB = 0;
export const DELAY = 1;
export const CHORUS = 2;
export const ROOM = 3;

export const EFFECT_NAMES = ['Reverb', 'Delay', 'Chorus', 'Room'];

/** What each FX of the Ui24R can be, the first one is the default */
export const ALLOWED_EFFECTS = [[REVERB], [REVERB, DELAY], [DELAY, CHORUS], [ROOM, DELAY]];

/** Values of `par1` to `par6` after the type was changed, by type */
const DEFAULTS = [[.5, .4, .5, 1, 0, 0], [0, .5, .3, 1, 0, 0], [.4, .5, 1, 0, 0, 0], [.5, .4, .5, 1, 0, 0]];

export interface EffectParam {
  /** `par1` to `par6` */
  number: number;
  caption: string;
  leds: LedMode;
  format: (value: number) => string;
}

const percent = (value: number) => `${Math.floor(100 * value)} %`;
const lowPass: EffectParam = { number: 4, caption: 'LPF', leds: 'fillFromTop', format: value => formatFrequency(400 * 55.125 ** value) };

/** Conversions from the values of the mixer (0 to 1), same as in the Soundcraft app */
const getReverbParams = (toMs: (value: number) => number): EffectParam[] => [
  { number: 1, caption: 'Time', leds: 'fill', format: value => formatMs(toMs(value)) },
  { number: 6, caption: 'Pre-delay', leds: 'fill', format: value => formatMs(50 * value ** 2) },
  { number: 2, caption: 'HF damping', leds: 'fill', format: percent },
  { number: 3, caption: 'Bass', leds: 'fill', format: percent },
  { number: 5, caption: 'HPF', leds: 'fill', format: value => formatFrequency(20 * 250 ** value) },
  lowPass,
];

/** Knobs of each effect type, in the order on the screen */
export const EFFECT_PARAMS: EffectParam[][] = [
  getReverbParams(value => 300 * (8 / .3) ** value),
  [
    // 0 is a time that follows the tempo, see `getNoteMs()`
    { number: 1, caption: 'Time', leds: 'point', format: value => formatMs(100 * 10 ** (1 - (1 - value) ** 2)) },
    { number: 3, caption: 'Feedback', leds: 'fill', format: percent },
    { ...lowPass, format: value => formatFrequency(20 * 1102.5 ** value) },
  ],
  [
    { number: 1, caption: 'Detune', leds: 'center', format: value => `${Math.trunc(-100 + 200 * value)} ct` },
    { number: 2, caption: 'Density', leds: 'fill', format: percent },
    { ...lowPass, number: 3 },
  ],
  getReverbParams(value => 100 * 10 ** value),
];

export const getDefault = (type: number, number: number) => DEFAULTS[type][number - 1];

/** Same steps as in the Soundcraft app: off while the values change, so that nothing is heard in between */
export const getEffectChange = (fx: number, type: number): Changes => [
  [`f.${fx}.bypass`, 1],
  [`f.${fx}.fxtype`, -1],
  [`f.${fx}.prmod`, 0],
  ...DEFAULTS[type].map((value, i): [string, number] => [`f.${fx}.par${i + 1}`, value]),
  [`f.${fx}.fxtype`, type],
  [`f.${fx}.bypass`, 0],
];

/** Length of the delay in beats, measured with a real Ui24R: 1/1 is one beat and no bar. Named like in the Soundcraft app. */
export const DELAY_NOTES = ['2/1', '1/1', '3/4', '2/3', '1/2', '1/3', '1/4', '1/6', '1/8', '1/16', '1/32'].map(text => {
  const [count, note] = text.split('/').map(Number);
  return { text, value: count / note / 2 };
});

/** Delay time that follows the tempo, `par2` is 1 for two beats */
export const getNoteMs = (par2: number, bpm: number) => 120_000 * par2 / bpm;

export const isDelayNote = (par1: number, par2: number, value: number) => par1 === 0 && Math.abs(par2 - value) < .002;

const [MIN_BPM, MAX_BPM] = [20, 400];
export const bpmToPosition = (bpm: number) => (bpm - MIN_BPM) / (MAX_BPM - MIN_BPM);
export const positionToBpm = (position: number) => Math.round(MIN_BPM + position * (MAX_BPM - MIN_BPM));
