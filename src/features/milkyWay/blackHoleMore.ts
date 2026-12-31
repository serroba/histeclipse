/**
 * More of a black hole for its card: where it is in the sky, how big it is, its star and the
 * orbit the two share. The sizes, distances and speeds are worked out from what was measured
 * (`astro/blackHoleOrbits.ts`), and the card says so.
 *
 * Pure: no DOM.
 */

import { horizonKm, nearestSpeed, separationAu, shadowKm } from '../../astro/blackHoleOrbits';
import { SUN_RADIUS_KM } from '../../astro/stellarSize';
import { KM_PER_AU } from '../../astro/starOrbits';
import { valueOf, type BlackHole, type Measured } from '../../data/blackHoles';
import { ly, measured, sentence } from './blackHoleWords';

type Fact = readonly [string, string];

const EARTH_RADIUS_KM = 6371;

const whole = (value: number): string => Math.round(value).toLocaleString('en');
const hundredths = (value: number): string => String(Number(value.toFixed(2)));
/** Two figures, with commas: "0.81", "16,000". */
const two = (value: number): string => Number(value.toPrecision(2)).toLocaleString('en');

const scaled = ({ best, low, high }: Measured, by: (value: number) => number): Measured => ({
  ...(best === undefined ? {} : { best: by(best) }),
  ...(low === undefined ? {} : { low: by(low) }),
  ...(high === undefined ? {} : { high: by(high) }),
});

/** Where to look for it, and how old its star's light is. */
export function whereFact({ constellation, kpc, kind }: BlackHole): Fact {
  const light =
    kind === 'lone'
      ? ''
      : ` The light of its star that we see now left about ${ly(valueOf(kpc))} years ago.`;
  return ['Where', `In ${constellation}, as seen from Earth.${light}`];
}

function sizeFact({ suns }: BlackHole): Fact {
  const across = measured(
    scaled(suns, (s) => 2 * horizonKm(s)),
    whole,
  );
  const shadow = measured(scaled(suns, shadowKm), two);
  return [
    'How big',
    `For a black hole of this mass with no spin, the event horizon is ${across} km across. Nothing escapes from inside it. Bent light makes its shadow look larger, ${shadow} km across.`,
  ];
}

/** How wide a star is: against the Sun, or against Earth for a white dwarf. */
function wide(width: number): string {
  if (width > 0.05) return `about ${two(width)} times as wide as the Sun`;
  return `about ${two((width * SUN_RADIUS_KM) / EARTH_RADIUS_KM)} times as wide as Earth`;
}

function starFact({ star }: BlackHole): readonly Fact[] {
  if (star === undefined) return [];
  const { suns, width, kelvin } = star;
  const said = [`${sentence(measured(suns, hundredths))} times the Sun’s mass`];
  if (width !== undefined) said.push(wide(width));
  const heat =
    kelvin === undefined
      ? ''
      : ` Its surface is at about ${two(kelvin - 273)} °C; the Sun’s is at 5,500 °C.`;
  return [['Its star', `${said.join(', and ')}.${heat}`]];
}

/** Near and far: against Earth's distance from the Sun, or in millions of km when close. */
function apart(near: number, far?: number): string {
  const close = near < 0.2;
  const say = (au: number) => two(close ? (au * KM_PER_AU) / 1e6 : au);
  const unit = close ? 'million km apart' : 'times as far apart as Earth and the Sun';
  const first = `${say(near)} ${unit}`;
  if (far === undefined) return first;
  return `${first} when nearest, and ${say(far)} ${close ? 'million km' : 'times'} when farthest`;
}

/** The size of the orbit, where both masses are known well enough to work it out. */
function separationOf({ suns, star, periodDays }: BlackHole): number | null {
  const known = suns.best !== undefined || (suns.low !== undefined && suns.high !== undefined);
  if (!known || star === undefined || periodDays === null) return null;
  return separationAu(valueOf(suns) + valueOf(star.suns), periodDays);
}

function orbitFact(hole: BlackHole): readonly Fact[] {
  const a = separationOf(hole);
  if (a === null || hole.periodDays === null) return [];
  const e = hole.orbit?.eccentricity ?? 0;
  const speed = two(nearestSpeed(a, hole.periodDays, e));
  const how =
    e < 0.1
      ? `The two stay about ${apart(a)}, and pass each other at ${speed} km/s.`
      : `The two are about ${apart(a * (1 - e), a * (1 + e))}. When nearest they pass each other at ${speed} km/s.`;
  return [['Its orbit', `${how} Worked out from their masses and the time once round.`]];
}

/** How big it is, its star and their orbit. */
export function moreFacts(hole: BlackHole): readonly Fact[] {
  return [sizeFact(hole), ...starFact(hole), ...orbitFact(hole)];
}

/** When it was first seen in X-rays, or first reported from its star's motion. */
export function foundFact({ found, kind, key }: BlackHole): readonly Fact[] {
  if (found === undefined) return [];
  if (key === 'maxi-j1820')
    return [
      [
        'How it was found',
        'The 2018 outburst appeared in visible light as ASASSN-18ey and in X-rays as MAXI J1820+070.',
      ],
    ];
  if (kind === 'xray') return [['How it was found', `First seen in X-rays, in ${String(found)}.`]];
  if (kind === 'lone') return [['How it was found', `First reported in ${String(found)}.`]];
  const gaia = key.startsWith('gaia-') ? ', as the Gaia spacecraft measured it' : '';
  return [
    ['How it was found', `From the way its star moves${gaia}. First reported in ${String(found)}.`],
  ];
}
