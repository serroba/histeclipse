import { expansionAt, LAST_SCATTERING_Z } from '../../astro/expansion';
import { earlyStage, type EarlyStageId } from '../../deepTime/beforeLight';
import {
  COSMIC_END,
  COSMIC_START,
  COSMIC_MARKS,
  cosmicAgeParam,
  formatCosmicAge,
} from '../../deepTime/cosmicTime';
import { pullbackAt, TRAVEL } from './pullback';

export const REVEAL = 30;
export const END = REVEAL + 10;
export const GALAXIES = 13;
const WEB = 20;
const WEB_AGE = 2.3;
const FIRST_GALAXY_AGE = 0.2829;
const FIRST_GALAXY_SCALE = expansionAt(FIRST_GALAXY_AGE).scale;
const lateRate = (COSMIC_END - WEB_AGE) / (REVEAL - WEB);
const speedUp = COSMIC_MARKS.find((mark) => mark.id === 'speed-up')?.ageGyr ?? 7.7;
const acceleration = WEB + (speedUp - WEB_AGE) / lateRate;
export const LIGHT = 4;

// Early epochs in the address are discrete, just as on the detailed clock. No
// invented time for inflation. Logarithmic age until the web, then constant
// years per second so the change in expansion rate can be seen directly.
const early: readonly [number, EarlyStageId][] = [
  [0, 'electroweak'],
  [0.85, 'hadrons'],
  [1.55, 'neutrinos'],
  [2, 'annihilation'],
  [2.5, 'nuclei'],
  [3.3, 'equality'],
];
const times: readonly [number, number][] = [
  [LIGHT, COSMIC_START],
  [6.3, 0.00315],
  [8, 0.02],
  [10, 0.09],
  [12, 0.2],
  [GALAXIES, FIRST_GALAXY_AGE],
  [16, 0.69],
  [WEB, WEB_AGE],
];

export const STOPS = [
  ['Big Bang', 0],
  ['Oldest light', LIGHT],
  ['Dark ages', 8],
  ['First stars', 12],
  ['Early galaxies', GALAXIES],
  ['Cosmic web', WEB],
  ['Acceleration', acceleration],
  ['Pull back', REVEAL],
  ['Today', END],
] as const;

export function secondsAt(age: number, epoch: EarlyStageId | null): number {
  if (epoch) return early.find(([, id]) => id === epoch)?.[0] ?? 0;
  if (age <= cosmicAgeParam(COSMIC_START)) return LIGHT;
  if (age >= COSMIC_END) return END;
  if (age >= WEB_AGE) return WEB + (age - WEB_AGE) / lateRate;
  let s = LIGHT,
    a = COSMIC_START;
  for (const [next, value] of times) {
    if (age <= value) return s + (next - s) * (Math.log(age / a) / Math.log(value / a));
    s = next;
    a = value;
  }
  return END;
}

function ageAt(seconds: number): number {
  let s = LIGHT,
    a = COSMIC_START;
  if (seconds <= LIGHT) return a;
  if (seconds >= REVEAL) return COSMIC_END;
  if (seconds >= WEB) return WEB_AGE + (seconds - WEB) * lateRate;
  for (const [next, value] of times) {
    if (seconds <= next) return a * (value / a) ** ((seconds - s) / (next - s));
    s = next;
    a = value;
  }
  return COSMIC_END;
}

export type Chapter = (typeof STOPS)[number][0];

// The labelled stops seek to representative moments within each chapter.
// Use the scene boundaries for both the visible title and its observation.
function chapter(t: number): [Chapter, string] {
  if (t < 2.5) return ['Big Bang', 'The hot Big Bang'];
  if (t < 3.3) return ['Big Bang', 'The first nuclei'];
  if (t < LIGHT) return ['Big Bang', 'A sea of plasma'];
  if (t < 6.3) return ['Oldest light', 'Light travels freely'];
  if (t < 11.55) return ['Dark ages', 'The dark ages'];
  if (t < GALAXIES) return ['First stars', 'The first stars'];
  if (t < 16) return ['Early galaxies', 'Early galaxies'];
  if (t < 18) return ['Early galaxies', 'Starlight ionizes the gas'];
  if (t < acceleration) return ['Cosmic web', 'The cosmic web'];
  if (t < REVEAL) return ['Acceleration', 'Expansion speeds up'];
  if (t < REVEAL + 6) return ['Pull back', 'The universe today'];
  return [t < REVEAL + TRAVEL ? 'Pull back' : 'Today', 'The observable universe'];
}

export interface JourneyMoment {
  chapter: Chapter;
  t: number;
  epoch: EarlyStageId | null;
  age: number;
  scale: number;
  stretch: number;
  name: string;
  when: string;
  spacing: number;
  boxWidth: number;
  pullback: ReturnType<typeof pullbackAt> | null;
  sinceGalaxies: number;
}
export function momentAt(t: number, startWidth = 4): JourneyMoment {
  const age = ageAt(t);
  const pullback =
    t < REVEAL ? null : pullbackAt(t - REVEAL, window.innerWidth, window.innerHeight, startWidth);
  const epoch = t < LIGHT ? (early.findLast(([s]) => s <= t)?.[1] ?? null) : null;
  const scale = expansionAt(age).scale;
  const stretch = scale * (1 + LAST_SCATTERING_Z);
  const [stop, name] = chapter(t);
  const when = epoch ? earlyStage(epoch)?.when : undefined;
  return {
    t,
    epoch,
    age,
    scale,
    stretch,
    chapter: stop,
    name,
    when: when ?? (stop === 'First stars' ? 'Around ' : '') + formatCosmicAge(age),
    // The additive floor keeps the slice filling the screen at early times.
    // A constant multiple of da/dt drives apparent motion at every scale.
    boxWidth: pullback?.boxWidth ?? 1 + 3 * scale,
    pullback,
    sinceGalaxies: scale / FIRST_GALAXY_SCALE,
    // Compress the huge change in scale, preserving continuous visible growth.
    spacing: 16 * stretch ** 0.204,
  };
}
