/**
 * What the thermometers and tide posts show in a year (#2061): the path that goes too far beside
 * the one that stays lower, and what has come back since.
 */

import type { Overshoot } from '../../data/overshoot';

/** Warmth closer than this counts as equal: the runs' medians wander by as much. */
const SAME_WARMTH = 0.05;
/** The sea counts as level below a centimetre. */
const SAME_SEA = 0.01;
/** CO₂ closer than this counts as equal, in ppm. */
const SAME_CO2 = 3;

/** Where the thermometer ends, °C. */
const HOTTEST = 3;
/** Where the post's top and its foot are, metres from the level around 2005. */
const TOP = 1.6;
const FOOT = -0.25;

export interface Tick {
  readonly name: string;
  /** From the bottom, as a part of the whole. */
  readonly at: number;
}

export interface Side {
  readonly name: string;
  readonly path: string;
  readonly warming: string;
  readonly sea: string;
  /** From the lowest to the highest, of the warming and then of the sea. */
  readonly ranges: readonly string[];
  /** How high the mercury, its highest mark and the water stand; no mark while it still climbs. */
  readonly mercury: number;
  readonly peak: number | null;
  readonly water: number;
}

export interface OvershootView {
  readonly year: number;
  readonly said: string;
  readonly sides: readonly Side[];
  readonly back: readonly { readonly name: string; readonly what: string }[];
  readonly note: string;
}

const degree = (value: number) => Math.min(1, Math.max(0, value / HOTTEST));
const depth = (value: number) => Math.min(1, Math.max(0, (value - FOOT) / (TOP - FOOT)));

export const DEGREES: readonly Tick[] = [0, 1, 2, 3].map((value) => ({
  name: `${String(value)} °C`,
  at: degree(value),
}));
export const METRES: readonly Tick[] = [0, 0.5, 1, 1.5].map((value) => ({
  name: value === 0 ? '0' : `${String(value)} m`,
  at: depth(value),
}));

/** A height: whole centimetres below a metre, then a tenth of a metre, then whole metres. */
export function height(metres: number): string {
  if (metres >= 9.95) return `${String(Math.round(metres))} m`;
  if (metres >= 0.995) return `${metres.toFixed(1)} m`;
  return `${String(Math.round(metres * 100))} cm`;
}

/** Two heights, the unit said once where it is the same. */
function between(low: number, high: number): string {
  const [from, to] = [height(low), height(high)];
  return `${from.endsWith(' cm') === to.endsWith(' cm') ? from.replace(/ c?m$/, '') : from} to ${to}`;
}

const at = (list: readonly number[], i: number) => list[i] ?? 0;

function side(name: string, path: Overshoot['paths']['far'], i: number): Side {
  const { warming, sea } = path;
  const now = at(warming.best, i);
  const highest = Math.max(...warming.best.slice(0, i + 1));
  return {
    name,
    path: path.id,
    warming: `${now.toFixed(1)} °C warmer`,
    sea: `sea up ${height(at(sea.best, i))}`,
    ranges: [
      `${at(warming.low, i).toFixed(1)} to ${at(warming.high, i).toFixed(1)} °C`,
      between(at(sea.low, i), at(sea.high, i)),
    ],
    mercury: degree(now),
    peak: highest - now > SAME_WARMTH ? degree(highest) : null,
    water: depth(at(sea.best, i)),
  };
}

/** The year in a sentence. */
function sentence(year: number, far: number, lower: number, gap: number): string {
  const start = `${String(year)}: `;
  if (far - lower <= SAME_WARMTH) {
    if (gap < SAME_SEA) return `${start}the two paths have barely parted.`;
    const [a, b] = [far.toFixed(1), lower.toFixed(1)];
    return `${start}${a === b ? `both paths are ${a} °C warmer than 1850–1900` : 'the two paths are as warm as each other, to a tenth of a degree'}. The sea is still ${height(gap)} higher on the one that went too far.`;
  }
  const sea =
    gap < SAME_SEA
      ? 'The sea has yet to tell them apart'
      : `The sea is ${height(gap)} higher on it`;
  return `${start}the path that goes too far is ${far.toFixed(1)} °C warmer than 1850–1900, the other ${lower.toFixed(1)} °C. ${sea}.`;
}

const LEVEL = 'much the same on both';

export function overshootView(data: Overshoot, asked: number): OvershootView {
  const { first, last, step, models, runs, gap: gaps } = data;
  const { far, lower } = data.paths;
  const i = Math.round((Math.min(last, Math.max(first, asked)) - first) / step);
  const end = (last - first) / step;
  const year = first + i * step;
  const warm = [at(far.warming.best, i), at(lower.warming.best, i)] as const;
  const air = [at(far.co2, i), at(lower.co2, i)] as const;
  const gap = at(far.sea.best, i) - at(lower.sea.best, i);
  const share = `${String(air[0])} against ${String(air[1])} ppm`;
  return {
    year,
    said: sentence(year, ...warm, gap),
    sides: [side('Goes too far', far, i), side('Stays lower', lower, i)],
    back: [
      { name: 'CO₂ in the air', what: air[0] - air[1] <= SAME_CO2 ? `${share}: ${LEVEL}` : share },
      {
        name: 'Warmth',
        what:
          warm[0] - warm[1] <= SAME_WARMTH
            ? LEVEL
            : `${warm[0].toFixed(1)} against ${warm[1].toFixed(1)} °C`,
      },
      {
        name: 'The sea',
        what:
          gap < SAME_SEA
            ? LEVEL
            : `${height(gap)} higher on the first; ${between(at(gaps.shared.low, i), at(gaps.shared.high, i))} from model to model`,
      },
    ],
    note: `All of this is modelled. Warming is the middle of ${String(runs)} runs of one climate model, and the range holds 90% of them. The sea’s rise is the average of ${String(models)} models, and the range runs from the lowest to the highest any of them makes likely: in ${String(last)}, ${between(at(far.sea.low, end), at(far.sea.high, end))} on the first path, as Antarctica’s ice may hold or give way. Every model leaves the sea higher on that path, in ${String(last)} by ${between(at(gaps.shared.low, end), at(gaps.shared.high, end))}, or by ${between(at(gaps.own.low, end), at(gaps.own.high, end))} when each uses its own temperatures.`,
  };
}
