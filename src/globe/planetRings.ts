/**
 * The rings of Uranus and Neptune (#1329): where each is, and how much of the light behind it
 * each stops. From NASA's Uranus Rings and Neptunian Rings Fact Sheets (NSSDCA, D. R. Williams).
 *
 * They are nothing like Saturn's. Uranus's are a few kilometres across (the widest, ε, 20 to 96)
 * and Neptune's are mostly dust; all reflect under 2% of the light on them, as dark as coal. At
 * their true widths and brightness nothing would show, so each is drawn as a line or a band at
 * its measured distance, far brighter than it is, and the caption says so. Left out: Uranus's two
 * dusty outer rings found in 2003, and the arcs in Neptune's Adams ring, which drift round it.
 */

import type { FarPlanet } from '../astro/planets';

/** A ring too narrow to have a width at this scale: drawn as a line. */
export interface NarrowRing {
  readonly name: string;
  /** From the planet's centre, km. */
  readonly radiusKm: number;
  /** How much light it stops, straight through: 1 − e^−τ is blocked. Zero where not given. */
  readonly opticalDepth: number;
}

/** A broad, faint sheet of dust: drawn as a band. */
export interface RingSheet {
  readonly name: string;
  readonly innerKm: number;
  readonly outerKm: number;
}

export const FAR_RINGS: Readonly<
  Record<
    FarPlanet,
    { readonly narrow: readonly NarrowRing[]; readonly sheets: readonly RingSheet[] }
  >
> = {
  uranus: {
    narrow: [
      { name: '6', radiusKm: 41_837, opticalDepth: 0.3 },
      { name: '5', radiusKm: 42_234, opticalDepth: 0.5 },
      { name: '4', radiusKm: 42_571, opticalDepth: 0.3 },
      { name: 'α', radiusKm: 44_718, opticalDepth: 0.4 },
      { name: 'β', radiusKm: 45_661, opticalDepth: 0.3 },
      { name: 'η', radiusKm: 47_176, opticalDepth: 0.4 },
      { name: 'γ', radiusKm: 47_627, opticalDepth: 0.3 },
      { name: 'δ', radiusKm: 48_300, opticalDepth: 0.5 },
      { name: 'λ', radiusKm: 50_024, opticalDepth: 0.1 },
      // 0.5 to 2.3 round the ring, which is widest where it is farthest out: the middle.
      { name: 'ε', radiusKm: 51_149, opticalDepth: 1.4 },
    ],
    sheets: [],
  },
  neptune: {
    narrow: [
      { name: 'Le Verrier', radiusKm: 53_200, opticalDepth: 0.01 },
      // No optical depth given.
      { name: 'Arago', radiusKm: 57_200, opticalDepth: 0 },
      // 0.01 to 0.1 away from its arcs.
      { name: 'Adams', radiusKm: 62_933, opticalDepth: 0.05 },
    ],
    sheets: [
      // About 2,000 km wide, centred 41,900 km out; optical depth about 0.0001, as Lassell's.
      { name: 'Galle', innerKm: 40_900, outerKm: 42_900 },
      // From Le Verrier out to Arago.
      { name: 'Lassell', innerKm: 53_200, outerKm: 57_200 },
    ],
  },
};

/** How opaque a sheet is drawn: a hundred times what it is, and still barely there. */
export const SHEET_OPACITY = 0.05;

/**
 * How opaque a narrow ring's line is drawn: the share of light it blocks, lifted so the faintest
 * still shows. Uranus's ε comes out strongest, Neptune's all near the floor.
 */
export function lineOpacity(opticalDepth: number): number {
  return 0.25 + 0.6 * (1 - Math.exp(-opticalDepth));
}
