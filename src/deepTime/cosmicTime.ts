/**
 * The universe's own clock (#1950): its age, from the oldest light we can see to today, on a
 * logarithmic axis, so the first million years get as much room as the last billions; and the
 * marks along it, each dated from its source through the expansion model. Pure.
 */

import {
  CMB_AGE,
  LAST_SCATTERING_Z,
  OMEGA_MATTER,
  OMEGA_RADIATION,
  TODAY,
  ageAtScale,
} from '../astro/expansion';
import { FIRST_SOLIDS_MA } from './formationClock';

/** The axis runs from the oldest light (the expansion table's first age) to today, Gyr. */
export const COSMIC_START = CMB_AGE;
export const COSMIC_END = TODAY;

const SPAN = Math.log(COSMIC_END / COSMIC_START);

/** Where `ageGyr` lies along the axis, 0 at the oldest light to 1 today. */
export function cosmicFraction(ageGyr: number): number {
  const age = Math.min(COSMIC_END, Math.max(COSMIC_START, ageGyr));
  return Math.log(age / COSMIC_START) / SPAN;
}

/** The age, Gyr, at `fraction` along the axis. */
export function cosmicAgeAt(fraction: number): number {
  const f = Math.min(1, Math.max(0, fraction));
  return f >= 1 ? COSMIC_END : COSMIC_START * Math.exp(f * SPAN);
}

/** The age, Gyr, of light seen today at redshift `z`. */
function ageAtRedshift(z: number): number {
  return ageAtScale(1 / (1 + z));
}

/** A mark along the clock: what happened, when, and whose figure dates it. */
export interface CosmicMark {
  readonly id: string;
  /** Its name on the clock. */
  readonly label: string;
  /** Gyr after the Big Bang. */
  readonly ageGyr: number;
  /** What it was, with its sources as citations. */
  readonly about: string;
}

/**
 * Dark energy's density stays the same as space grows while matter thins out, so it takes over
 * where the two are equal: a³ = Ωm / ΩΛ, in a flat universe ΩΛ = 1 − Ωm − Ωr.
 */
const DARK_ENERGY_SCALE = Math.cbrt(OMEGA_MATTER / (1 - OMEGA_MATTER - OMEGA_RADIATION));

/** The marks, in order of age. */
export const COSMIC_MARKS: readonly CosmicMark[] = [
  {
    id: 'oldest-light',
    label: 'Oldest light',
    ageGyr: COSMIC_START,
    about: `The universe turns transparent and light first travels freely, at redshift ${String(LAST_SCATTERING_Z)} ([Planck](planck2018Cosmology)). It is the oldest light we can see, from when the universe was about 1,100 times smaller than today.`,
  },
  {
    id: 'earliest-galaxy',
    label: 'Earliest galaxy seen',
    ageGyr: ageAtRedshift(14.1793),
    about:
      'JADES-GS-z14-0, the most distant galaxy whose distance has been measured from its spectrum, at redshift 14.1793 ([Schouws et al. 2025](schouws2025Jades)). Before it the universe was dark: no galaxy has been seen from then.',
  },
  {
    id: 'sun-forms',
    label: 'Sun forms',
    ageGyr: TODAY - FIRST_SOLIDS_MA / 1000,
    about:
      'The Solar System’s first solids condense, 4,567.3 million years ago ([Connelly et al. 2012](connelly2012)).',
  },
  {
    id: 'dark-energy',
    label: 'Dark energy takes over',
    ageGyr: ageAtScale(DARK_ENERGY_SCALE),
    about:
      'From here dark energy outweighs matter and the stretching of space starts to speed up, by the densities in the [Planck](planck2018Cosmology) model this clock follows.',
  },
  {
    id: 'today',
    label: 'Today',
    ageGyr: COSMIC_END,
    about: 'Today, as the galaxies are mapped by the surveys.',
  },
];

/** The last mark reached at `ageGyr`. */
export function cosmicMarkAt(ageGyr: number): CosmicMark {
  let reached = COSMIC_MARKS[0];
  for (const mark of COSMIC_MARKS) if (mark.ageGyr <= ageGyr * (1 + 1e-9)) reached = mark;
  if (reached === undefined) throw new Error('No cosmic marks');
  return reached;
}

/** An age in words: "380,000 years", "290 million years", "9.2 billion years". */
export function formatCosmicAge(ageGyr: number): string {
  if (ageGyr < 0.001) {
    const thousands = Math.round(ageGyr * 1e5) * 10;
    return `${thousands.toLocaleString('en-GB')},000 years`;
  }
  if (ageGyr < 1) return `${String(Math.round(ageGyr * 1000))} million years`;
  return `${ageGyr.toFixed(1)} billion years`;
}

/** The age as the address keeps it: four significant figures. */
export function cosmicAgeParam(ageGyr: number): number {
  return Number(ageGyr.toPrecision(4));
}

const EARLIEST_GALAXY = COSMIC_MARKS.find((mark) => mark.id === 'earliest-galaxy')?.ageGyr ?? 0.29;
/** By here most of the galaxies the surveys map are drawn whole. */
const GALAXIES_WHOLE = 2;

/**
 * How much of today's galaxies to draw at `ageGyr`, 0 to 1. The catalogues give them as they
 * are now, so before the earliest galaxy seen none is drawn, and they come in over the first
 * two billion years. How they formed is #1953's to show; this only keeps today's galaxies out
 * of a time before them.
 */
export function galaxiesShown(ageGyr: number): number {
  if (ageGyr <= EARLIEST_GALAXY) return 0;
  if (ageGyr >= GALAXIES_WHOLE) return 1;
  return Math.log(ageGyr / EARLIEST_GALAXY) / Math.log(GALAXIES_WHOLE / EARLIEST_GALAXY);
}
