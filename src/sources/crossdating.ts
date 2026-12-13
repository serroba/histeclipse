/**
 * Crossdating, to try (#1491): a master chronology of ring widths, a year each, and an older beam
 * with rings of its own, to slide along it until the patterns agree. Both are made up for the
 * drawing, from a fixed seed so they are the same every time: the beam is a slower-growing tree of
 * the same years, so it matches in one place only, as a real one does.
 */

/** The master chronology's first and last years. */
export const MASTER = { first: 1850, last: 2000 } as const;

/** The beam: how many rings it has, and the year its outer ring truly grew. */
export const BEAM = { rings: 40, outer: 1903 } as const;

/** Where the beam's outer ring can be slid to: from where its inner ring meets the master's first. */
export const SLIDE = { first: MASTER.first + BEAM.rings - 1, last: MASTER.last } as const;

/** A small fixed-seed random generator (mulberry32), so the made-up rings never change. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const masterRandom = seeded(1491);
/** The master's ring widths, a year each from its first: good years wide, a dry one now and then narrow. */
export const MASTER_WIDTHS: readonly number[] = Array.from(
  { length: MASTER.last - MASTER.first + 1 },
  () => {
    const year = 0.6 + 0.8 * masterRandom();
    return masterRandom() < 0.1 ? year * 0.35 : year;
  },
);

const beamRandom = seeded(775);
/** The beam's ring widths, inner first: the master's years, grown slower, with a little of its own. */
export const BEAM_WIDTHS: readonly number[] = MASTER_WIDTHS.slice(
  BEAM.outer - BEAM.rings + 1 - MASTER.first,
  BEAM.outer + 1 - MASTER.first,
).map((width) => width * 0.7 * (0.9 + 0.2 * beamRandom()));

/** The master's width in `year`. */
function masterWidth(year: number): number {
  return MASTER_WIDTHS[year - MASTER.first] ?? 0;
}

/**
 * How well the beam's rings agree with the master's with its outer ring at `outer`: their
 * correlation, from −1 to 1.
 */
export function agreement(outer: number): number {
  const master = BEAM_WIDTHS.map((_, at) => masterWidth(outer - BEAM.rings + 1 + at));
  const mean = (values: readonly number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length;
  const beamMean = mean(BEAM_WIDTHS);
  const masterMean = mean(master);
  let both = 0;
  let beamSquares = 0;
  let masterSquares = 0;
  BEAM_WIDTHS.forEach((width, at) => {
    const beam = width - beamMean;
    const other = (master[at] ?? 0) - masterMean;
    both += beam * other;
    beamSquares += beam * beam;
    masterSquares += other * other;
  });
  return both / Math.sqrt(beamSquares * masterSquares);
}

/** They match: as close as a real crossdating would accept. */
export const MATCH = 0.9;
