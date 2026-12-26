/**
 * A giant impact simulated particle by particle, as the site plays it: the file the simulation's
 * exporter writes, read. `impactSampler.ts` says where each particle is between its keyframes.
 *
 * In Earth radii about the proto-Earth's centre, in the frame of its spin axis, as
 * `impactModel.ts` has it: y along the axis, the equator the x–z plane, Earth turning so that a
 * point goes from (1, 0, 0) towards (0, 0, −1).
 *
 * Pure.
 */

import * as v from 'valibot';

const HeadSchema = v.object({
  count: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(100_000)),
  /** Each keyframe's moment, seconds since the bodies touch. */
  times: v.pipe(v.array(v.number()), v.minLength(4)),
  /** The furthest distance kept on each axis, Earth radii. */
  reach: v.pipe(v.number(), v.gtValue(0)),
  /**
   * How big to draw particles, Earth radii, for touching ones to close into a surface: the few
   * kept of Earth's surface, and the rest, flung out, at their own size.
   */
  ball: v.pipe(v.number(), v.gtValue(0)),
  drop: v.pipe(v.number(), v.gtValue(0)),
});

/** How many steps a coordinate is kept in, from the centre to the reach. */
const STEPS = 4095;

/** The share of a run's time over which it gives way, at its end. */
const GIVES_WAY = 0.3;

/** What a particle's kind says, bit by bit. */
export const KIND = { iron: 1, theia: 2, surface: 4 } as const;

export interface ImpactRun {
  readonly count: number;
  /** Each particle's drawn radius, Earth radii. */
  readonly sizes: Float32Array;
  readonly times: readonly number[];
  readonly kinds: Uint8Array;
  /** Every keyframe's x, y, z for every particle, Earth radii. */
  readonly places: Float32Array;
  /** Every keyframe's heat for every particle, 0 to 1. */
  readonly heats: Float32Array;
  /**
   * How far out each particle's orbit settles once the run ends, Earth radii: the circle that
   * keeps its angular momentum. 0 for what is part of Earth, or gone.
   */
  readonly settles: Float32Array;
}

export function readImpactRun(bytes: ArrayBuffer): ImpactRun {
  const size = new DataView(bytes).getUint32(0, true);
  const head = v.parse(
    HeadSchema,
    JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, size))),
  );
  const { count, times, reach, ball, drop } = head;
  const each = count * times.length;
  const body = 4 + size;
  const settled = 4 * Math.ceil((body + count + 7 * each) / 4);
  if (bytes.byteLength !== settled + 4 * count) throw new Error('The impact is cut short');
  // Each number is kept as its change in pace since the keyframe before, low bytes then high.
  const low = new Uint8Array(bytes, body + count, 3 * each);
  const high = new Uint8Array(bytes, body + count + 3 * each, 3 * each);
  const whole = new Int16Array(3 * each);
  const places = new Float32Array(3 * each);
  const row = 3 * count;
  for (let k = 0; k < whole.length; k += 1) {
    const change = (low[k] ?? 0) + 256 * (high[k] ?? 0);
    const last = k < row ? 0 : (whole[k - row] ?? 0);
    const prior = k < 2 * row ? 0 : (whole[k - 2 * row] ?? 0);
    whole[k] = change + 2 * last - prior;
    const share = (whole[k] ?? 0) / STEPS;
    places[k] = Math.sign(share) * share * share * reach;
  }
  const warm = new Uint8Array(bytes, body + count + 6 * each, each).slice();
  for (let k = count; k < warm.length; k += 1) warm[k] = (warm[k] ?? 0) + (warm[k - count] ?? 0);
  const kinds = new Uint8Array(bytes, body, count);
  return {
    count,
    sizes: Float32Array.from(kinds, (kind) => ((kind & KIND.surface) === 0 ? drop : ball)),
    times,
    kinds,
    places,
    heats: Float32Array.from(warm, (heat) => heat / 255),
    settles: new Float32Array(bytes, settled, count),
  };
}

/** How much of a run is seen at `seconds`: all, until it gives way to the settled disc. */
export function runShare(run: ImpactRun, seconds: number): number {
  const end = run.times.at(-1) ?? 0;
  if (seconds < (run.times[0] ?? 0) || seconds >= end) return 0;
  return Math.min(1, (end - seconds) / (GIVES_WAY * end));
}
