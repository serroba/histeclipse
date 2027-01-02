/**
 * Three of the heaviest black holes known, modelled close up: TON 618, Phoenix A and
 * Holmberg 15A. No telescope has shown any of them, so what is drawn is worked out from their
 * mass and from how much gas falls in; what nobody knows (how they spin, how they are tilted,
 * each cloud and star) is drawn for looks, and the story beside the view says which is which
 * (`giantStory.ts`, `docs/giants.md`).
 *
 * Lengths are in light-years, or in radii of the horizon where said. Pure: numbers only.
 */

import { GRAVITATIONAL_RADIUS_KM } from '../centralBlackHoles';
import type { FamousObject } from '../famousObjects';
import type { SwarmOf } from './swarm';

const KM_PER_LIGHT_YEAR = 9.460_730_472_580_8e12;
const DAYS_PER_YEAR = 365.25;

/** Two widths of the view, light-years across: a thing starts to show at the first, and is all
 * there at the second. */
export type Window = readonly [from: number, whole: number];

interface Jets {
  /** How bright each is, 0 to 1: the one that leans our way, and the other. */
  readonly light: readonly [near: number, far: number];
  /** How far each reaches. */
  readonly long: number;
  /** How wide they open: their width over their length. */
  readonly spread: number;
  /** How wide the bubbles at their ends are, if they blow any. */
  readonly bubbles: number;
  readonly colour: readonly [number, number, number];
  /** Where they fade again, closer in. */
  readonly gone: Window;
}

export interface Giant {
  readonly id: string;
  /** Each mass its card gives, billions of Suns, in the card's order. The first is drawn until
   * another is picked. */
  readonly billions: readonly [number, ...number[]];
  /** How far its axis leans from our line of sight, degrees, and which way on the sky, from north
   * to east. */
  readonly tilt: number;
  readonly turned: number;
  /** A thin, hot disc of gas: how much falls in, Suns a year, and how bright it is drawn. */
  readonly disc: { readonly sunsAYear: number; readonly shine: number } | null;
  /** How bright the thin, hot haze round a starved one is drawn, 0 to 1. */
  readonly haze: number;
  readonly jets: Jets;
  readonly swarm: SwarmOf;
  /** The point of light it is from far off, and where that gives way to its disc. */
  readonly glare: {
    readonly colour: readonly [number, number, number];
    readonly gone: Window;
  };
  /** Where the model takes over from what telescopes saw. */
  readonly takesOver: Window;
  /** The stars behind it: how bright, and where they show; and where its dust is all round. */
  readonly stars: { readonly bright: number; readonly shows: Window };
  readonly dusty: Window | null;
  /** The light of its galaxy's stars together, where telescopes see it: how far from the middle
   * it falls to half, and where it is left behind. */
  readonly galaxy: {
    readonly colour: readonly [number, number, number];
    readonly bright: number;
    readonly half: number;
    readonly gone: Window;
  } | null;
}

/** The radius of the horizon of a black hole that does not spin, light-years. */
export function horizonRadius(billion: number): number {
  return (2 * GRAVITATIONAL_RADIUS_KM * billion * 1e9) / KM_PER_LIGHT_YEAR;
}

/** How wide its dark middle looks, light-years: √27 GM/c² either side, for one that does not
 * spin. */
export function darkAcross(billion: number): number {
  return Math.sqrt(27) * horizonRadius(billion);
}

/** Years that gas or a star `away` light-years from it takes to go round once, by Kepler's third
 * law: round a black hole that does not spin it holds right down to the disc's inner edge. */
export function lapYears(billion: number, away: number): number {
  return (2 * Math.PI * away ** 1.5) / Math.sqrt(horizonRadius(billion) / 2);
}

/** The disc's inner edge round one that does not spin, in radii of the horizon: nearer, nothing
 * goes round for long. */
export const INNER_EDGE = 3;

/**
 * How hot a thin disc is at its hottest, in kelvin, round one that does not spin
 * ([Laor & Davis 2011](laorDavis2011), equation 1 and the text after it).
 */
export function hottestKelvin(billion: number, sunsAYear: number): number {
  return 0.1 * 8.6e5 * sunsAYear ** 0.25 * (billion * 10) ** -0.5;
}

/** Seconds watched that one lap plays in, of what fills the view. */
const LAP_PLAYS = 14;
/** How far out what is followed goes round, as a share of the view's width. */
const FOLLOWED = 1 / 8;

/** Years that pass in each second watched, in a view this wide. */
export function yearsPerSecond(billion: number, wide: number): number {
  const at = Math.max(INNER_EDGE * horizonRadius(billion), wide * FOLLOWED);
  return lapYears(billion, at) / LAP_PLAYS;
}

/** In words, rounded: "1 second here is about 20 days". */
export function paceInWords(years: number): string {
  const round = (value: number) => Number(value.toPrecision(1));
  const said = (value: number, unit: string) =>
    `1 second here is about ${round(value).toLocaleString('en-US')} ${unit}`;
  if (years < 1) return said(years * DAYS_PER_YEAR, 'days');
  return years < 1e6 ? said(years, 'years') : said(years / 1e6, 'million years');
}

/** How much of something shows in a view this wide, 0 to 1. */
export function shown(wide: number, [from, whole]: Window): number {
  const t = Math.log(from / wide) / Math.log(from / whole);
  const held = Math.min(1, Math.max(0, t));
  return held * held * (3 - 2 * held);
}

/** Nearer than the camera comes. */
const NEVER: Window = [1e-6, 1e-7];

export const GIANTS: readonly Giant[] = [
  {
    id: 'ton-618',
    billions: [66, 41],
    tilt: 62,
    // Its radio jet points north-east (Li et al. 2021).
    turned: 45,
    disc: { sunsAYear: 250, shine: 0.78 },
    haze: 0,
    jets: {
      light: [0.5, 0.1],
      long: 1000,
      spread: 0.045,
      bubbles: 0,
      colour: [0.5, 0.72, 1],
      gone: NEVER,
    },
    // The gas whose speed it was weighed by: 5.4 light-years out, if the rule found round smaller
    // ones holds (Bentz et al. 2013).
    swarm: {
      look: 'light',
      count: 1100,
      within: [3.2, 8],
      crowd: 1,
      lean: 34,
      sizes: [0.1, 0.5],
      tint: [0.9, 0.86, 1],
      bright: 1,
      shifts: 1,
      shows: [500, 90],
      gone: [3.2, 1.1],
    },
    glare: { colour: [0.82, 0.92, 1], gone: [30, 1.6] },
    takesOver: [7e6, 1.2e6],
    stars: { bright: 1, shows: [3e5, 3e3] },
    dusty: null,
    galaxy: null,
  },
  {
    id: 'phoenix-a',
    billions: [18, 100],
    tilt: 70,
    turned: 8,
    disc: { sunsAYear: 5, shine: 0.7 },
    haze: 0,
    jets: {
      light: [0.5, 0.34],
      long: 52_000,
      spread: 0.09,
      bubbles: 20_000,
      colour: [1, 0.42, 0.3],
      gone: NEVER,
    },
    swarm: {
      look: 'smoke',
      count: 420,
      within: [7, 24],
      crowd: 0.8,
      lean: 38,
      sizes: [5, 15],
      tint: [0.3, 0.2, 0.13],
      bright: 0.62,
      shifts: 0,
      shows: [1500, 160],
      gone: [3, 1.2],
    },
    glare: { colour: [0.85, 0.5, 0.3], gone: [60, 9] },
    takesOver: [3e7, 4e6],
    stars: { bright: 1, shows: [3e5, 3e3] },
    dusty: [70, 14],
    galaxy: null,
  },
  {
    id: 'holmberg-15a',
    billions: [40, 21.6],
    tilt: 66,
    turned: 60,
    disc: null,
    haze: 0.5,
    jets: {
      light: [0.16, 0.12],
      long: 3000,
      spread: 0.06,
      bubbles: 0,
      colour: [1, 0.66, 0.42],
      gone: [40, 2],
    },
    // The stars whose speed it was weighed by, out to where its pull and theirs are even and on
    // (3.8 kiloparsecs: Mehrgan et al. 2019).
    swarm: {
      look: 'light',
      count: 3600,
      within: [350, 26_000],
      crowd: 0.55,
      lean: 90,
      sizes: [70, 420],
      tint: [1, 0.84, 0.62],
      bright: 1,
      shifts: 0.8,
      shows: [3.5e5, 1.2e5],
      gone: [700, 90],
    },
    glare: { colour: [0.3, 0.33, 0.4], gone: [4, 0.8] },
    takesOver: [4.5e5, 1.5e5],
    stars: { bright: 1.9, shows: [6000, 500] },
    dusty: null,
    // Wide and faint in the middle: even for some 15,000 light-years (López-Cruz et al. 2014).
    galaxy: { colour: [1, 0.8, 0.52], bright: 0.2, half: 15_000, gone: [2e4, 800] },
  },
];

/** The giant that is modelled of a famous object, if it is one. */
export function giantOf({ id }: Pick<FamousObject, 'id'>): Giant | undefined {
  return GIANTS.find((giant) => giant.id === id);
}

/** As near as the camera comes, in radii of the heaviest mass's horizon: its dark middle then
 * fills most of the view. */
const NEAREST = 9;

/** As near as the camera comes to it, light-years. */
export function nearestTo({ billions }: Giant): number {
  return NEAREST * horizonRadius(Math.max(...billions));
}
