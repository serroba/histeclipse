/**
 * One ray of light on its way to us, in the expansion model: how far away it is at each age of the
 * universe, with the place it left and the two limits of what we can see. Distances in billions of
 * light-years. Pure.
 */

import { CMB_AGE, TODAY, expansionAt } from '../../../astro/expansion';

/** What light is followed from. */
export interface LightSource {
  readonly id: string;
  readonly name: string;
  /** The universe's age when the light left, Gyr. */
  readonly ageGyr: number;
  /** How far away the place it left is today. */
  readonly comovingGly: number;
}

/** The light every direction of the sky brings, which no galaxy gave off. */
export const OLDEST_LIGHT: LightSource = {
  id: 'cmb',
  name: 'The oldest light',
  ageGyr: CMB_AGE,
  comovingGly: expansionAt(CMB_AGE).comoving,
};

/** `true`, distances as they were then; `today`, each place held where it is today. */
export type Spacing = 'true' | 'today';

export interface LightMoment {
  readonly ageGyr: number;
  /** To the farthest place light could have come from by then. */
  readonly horizon: number;
  /** To the places the oldest light we see left. */
  readonly oldest: number;
  /** To the place this light leaves. */
  readonly source: number;
  /** To the light itself; null before it has left. */
  readonly light: number | null;
  /** The same on today's spacing, for where it is among the galaxies. */
  readonly among: number | null;
  /** Whether space stretches faster than the light gains on it. */
  readonly losing: boolean;
}

/** Whether the light from `source` has left by `ageGyr`. The address keeps an age to four figures,
 * which may round it down to just before. */
export function left(source: LightSource, ageGyr: number): boolean {
  return ageGyr * 1.0005 >= source.ageGyr;
}

/** Everything at `ageGyr`, for light from `source`. */
export function lightAt(source: LightSource, ageGyr: number, spacing: Spacing): LightMoment {
  const then = expansionAt(ageGyr);
  const by = spacing === 'today' ? 1 : then.scale;
  // Catalogue ages are rounded to a million years: light never starts farther off than its source.
  const among = left(source, ageGyr) ? Math.min(source.comovingGly, then.comoving) : null;
  return {
    ageGyr,
    horizon: (then.horizon / then.scale) * by,
    oldest: OLDEST_LIGHT.comovingGly * by,
    source: source.comovingGly * by,
    light: among === null ? null : among * by,
    among,
    losing: among !== null && ageGyr < TODAY && expansionAt(ageGyr * 1.01).light > then.light,
  };
}
