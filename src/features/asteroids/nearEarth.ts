/**
 * Apophis, Bennu and Ryugu (#1329): placed piece by piece, as close
 * passes turn their orbits (`astro/nearEarth.ts`), each named, with a card saying how sure its
 * place is.
 */

import { lapDays } from '../../astro/comets';
import { nearEarthPosition, segmentAt, type NearEarthBody } from '../../astro/nearEarth';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { SceneAsteroid } from './beltLayer';

const DAYS_PER_YEAR = 365.25;

/** The bodies with a piece held at `jdTT`, placed from Earth, given Earth's place from the Sun. */
export function nearEarthInView(
  bodies: readonly NearEarthBody[],
  jdTT: number,
  earthKm: readonly [number, number, number],
  opacity = 1,
): SceneAsteroid[] {
  return bodies.flatMap((body) => {
    const at = nearEarthPosition(body, jdTT);
    if (at === null) return [];
    return [
      {
        number: body.number,
        name: body.name,
        diameterKm: body.diameterKm,
        named: true,
        opacity,
        km: [at[0] - earthKm[0], at[1] - earthKm[1], at[2] - earthKm[2]],
      },
    ];
  });
}

/** A body's card at `jdTT`: what it is, its size, its orbit then, and how sure its place is. */
export function nearEarthCard(body: NearEarthBody, jdTT: number): MarkerCardContent {
  const segment = segmentAt(body, jdTT);
  const jpl = `https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=${body.number}`;
  const facts: (readonly [string, string])[] = [
    [
      'What',
      'Near-Earth asteroid: its passes near Earth turn its orbit, so it is placed piece by piece',
    ],
    ['Across', `${String(Math.round(body.diameterKm * 1000))} m`],
    ['Minor planet', `number ${body.number}`],
  ];
  if (segment !== null) {
    const lap = lapDays(segment);
    const a = segment.qAu / (1 - segment.eccentricity);
    facts.push(
      [
        'Orbit',
        `${segment.qAu.toFixed(2)} to ${(a * (1 + segment.eccentricity)).toFixed(2)} AU from the Sun, once round every ${lap === null ? '–' : (lap / DAYS_PER_YEAR).toFixed(2)} years`,
      ],
      [
        'Where',
        `Within ${segment.offDegrees.toFixed(2)}° of JPL’s place, seen from the Sun, on an orbit held for ${String(Math.round(segment.toJdTT - segment.fromJdTT))} days`,
      ],
    );
  }
  return {
    title: body.name,
    facts,
    links: [{ label: 'JPL Small-Body Database', href: jpl }],
    note: `Size: JPL’s Small-Body Database; where it is: its orbit from JPL Horizons, piece by piece from 1900 to 2100.`,
  };
}
