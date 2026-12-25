/**
 * The countries that produce the most of something, a metal (#2075) or fuel (#2077), named on the
 * globe beside their lights and listed in words, each with its share of the world's.
 *
 * Pure.
 */

export interface Producer {
  readonly name: string;
  readonly at: readonly [number, number];
  readonly share: number;
  /** What its label says after its name, in place of its share. */
  readonly words?: string;
}

/** Names too long for a label on the globe. */
const SHORT: Readonly<Record<string, string>> = { COD: 'DR Congo', ARE: 'UAE' };

/** The countries named beside their lights: the most first. */
const NAMED = 8;
/** Those listed in words. */
const LISTED = 5;

/** A share, 0 to 1, as a whole per cent; a trace is not nought. */
export const percent = (part: number): string =>
  part > 0 && part < 0.005 ? 'under 1%' : `${String(Math.round(part * 100))}%`;

/** The countries to name, of all that made some, the most first. */
export function mostFirst(
  countries: readonly {
    readonly code: string;
    readonly name: string;
    readonly at: readonly [number, number];
    readonly made: number;
  }[],
  world: number,
): readonly Producer[] {
  if (world === 0) return [];
  return countries
    .filter(({ made }) => made > 0)
    .sort((a, b) => b.made - a.made)
    .slice(0, NAMED)
    .map(({ code, name, at, made }) => ({ name: SHORT[code] ?? name, at, share: made / world }));
}

/** A producer's label on the globe. */
export const producerWords = ({ name, share, words }: Producer): string =>
  `${name}${words ?? ` ${percent(share)}`}`;

/** The first few in words, for those who do not see the globe. */
export const listedWords = (producers: readonly Producer[]): string =>
  producers.slice(0, LISTED).map(producerWords).join(', ');
