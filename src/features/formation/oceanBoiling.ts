/**
 * The ocean boiled away by an impact, and raining back (#1732): a body some 400 to 500 km across
 * boils the whole ocean into steam, and the steam rains back over a few thousand years (Sleep
 * 2010). From none to four such struck before about 3,800 million years ago (Zahnle et al.
 * 2007); the oceans boiled again and again until about 4,000 million (Marchi et al. 2014). Two
 * are drawn, at dates invented between those, as an illustration of the kind, not a count.
 *
 * A few thousand years is a sliver of the clock's tenfolds, so each is drawn as the clock passes
 * it over a few seconds of real time, as the impacts themselves are (`BOIL_SECONDS`, in the
 * skin), the clock lingering there.
 *
 * Pure.
 */

import type { Surface } from './coolingModel';

/** An ocean-boiling impact drawn: when, Ma, and where it strikes, on the side in view. */
export interface Boiling {
  readonly ma: number;
  readonly place: { readonly latitude: number; readonly longitude: number };
  readonly fromAzimuth: number;
  readonly angleDegrees: number;
}

/** The two drawn: dates invented, within the papers' span. */
export const BOILINGS: readonly Boiling[] = [
  { ma: 4200, place: { latitude: 18, longitude: -22 }, fromAzimuth: 240, angleDegrees: 40 },
  { ma: 4100, place: { latitude: 44, longitude: 24 }, fromAzimuth: 120, angleDegrees: 50 },
];

/** The share of its playing the ocean takes to boil away, and then the surface stays bare. */
const BOILING = 0.15;
const BARE = 0.35;

/** A drawn crater, km: a basin of the kind such a body leaves, drawn large enough to see. */
const CRATER_KM = 2500;

/** `surface` boiled `through` its window: the ocean to steam, the rock hot, the steam raining back. */
export function boiled(surface: Surface, through: number): Surface {
  const mix = (from: number, to: number, share: number): number => from + (to - from) * share;
  if (through < BOILING) {
    const gone = through / BOILING;
    return {
      ...surface,
      ocean: surface.ocean * (1 - gone),
      steam: mix(surface.steam, 1, gone),
      heat: mix(surface.heat, 0.7, gone),
      warmth: mix(surface.warmth, 1, gone),
      stage: 'boiled',
    };
  }
  if (through < BARE) {
    const cooling = (through - BOILING) / (BARE - BOILING);
    return {
      ...surface,
      ocean: 0,
      steam: 1,
      heat: mix(0.7, 0.45, cooling),
      warmth: 1,
      stage: 'boiled',
    };
  }
  const back = (through - BARE) / (1 - BARE);
  return {
    ...surface,
    ocean: surface.ocean * back,
    steam: mix(1, surface.steam, back),
    heat: mix(0.45, surface.heat, back),
    warmth: mix(1, surface.warmth, back),
    stage: 'rain',
  };
}

/** The strike that boils it, as the globe plays one: fiery, its veil round the whole globe. */
export function boilingStrike(boiling: Boiling): {
  readonly place: Boiling['place'];
  readonly craterKm: number;
  readonly fromAzimuth: number;
  readonly angleDegrees: number;
  readonly worldwide: number;
} {
  return {
    place: boiling.place,
    craterKm: CRATER_KM,
    fromAzimuth: boiling.fromAzimuth,
    angleDegrees: boiling.angleDegrees,
    worldwide: 1,
  };
}
