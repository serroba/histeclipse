/**
 * The Milky Way face on, as the panel beside the globe draws it (`galaxyPanel.ts`): each arm's
 * band and centre line, solid where the parallaxes reach and dashed on to its tangency, the bar,
 * rings of distance from the centre, and the Sun. North Galactic pole up, out of the page; the
 * Galaxy turns clockwise; the Sun below the centre, as if looking down on it from above the Sun.
 *
 * Pure: SVG path data and words, no DOM.
 */

import {
  armsDrawn,
  barEnds,
  galacticYearMyr,
  LY_PER_KPC,
  R0_KPC,
  SUN,
  SUN_SPEED_KM_S,
  sunAngleBack,
  sunAt,
  orbitsSince,
  Z_SUN_PC,
  type Point,
} from '../../astro/milkyWay';

/** The map's box: this many SVG units wide and high, the centre in the middle. */
export const MAP_SIZE = 240;
/** How far from the centre the box reaches, kpc. */
const REACH_KPC = 14;
const SCALE = MAP_SIZE / 2 / REACH_KPC;

/**
 * Where a point in the Galaxy's frame (`astro/milkyWay`) is on the map. The frame has the Sun
 * on +y, seen from the north Galactic pole; the map turns it half round, so the Sun is below the
 * centre and the reader looks out from it towards the centre, still from the north: the Galaxy
 * turns clockwise, the Sun moving to the left.
 */
export function onMap([x, y]: Point): Point {
  return [MAP_SIZE / 2 - x * SCALE, MAP_SIZE / 2 + y * SCALE];
}

function path(points: readonly Point[], closed = false): string {
  const parts = points.map((point, index) => {
    const [x, y] = onMap(point);
    return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return `${parts.join(' ')}${closed ? ' Z' : ''}`;
}

export interface ArmOnMap {
  readonly id: string;
  readonly name: string;
  readonly band: string;
  readonly measured: string;
  readonly extended: string | null;
  /** Where its name goes: the outer end of what the parallaxes reach. */
  readonly label: Point;
}

/** A ring of distance from the centre, and its words. */
interface Ring {
  readonly r: number;
  readonly text: string;
}

export interface GalaxyMap {
  readonly arms: readonly ArmOnMap[];
  readonly bar: readonly [Point, Point];
  readonly centre: Point;
  readonly sun: Point;
  readonly rings: readonly Ring[];
}

/** The rings drawn, light-years from the centre. */
const RING_LY = [20_000, 40_000];

export function galaxyMap(): GalaxyMap {
  return {
    arms: armsDrawn().map(({ arm, measured, extended, band }) => ({
      id: arm.id,
      name: arm.name,
      band: path(band, true),
      measured: path(measured),
      extended: extended.length > 1 ? path(extended) : null,
      label: onMap(measured.at(-1) ?? [0, 0]),
    })),
    bar: [onMap(barEnds()[0]), onMap(barEnds()[1])],
    centre: onMap([0, 0]),
    sun: onMap(SUN),
    rings: RING_LY.map((ly) => ({
      r: (ly / LY_PER_KPC) * SCALE,
      text: `${ly.toLocaleString('en')} light-years`,
    })),
  };
}

/** A number of light-years, rounded to the hundred. */
export function lightYears(kpc: number): string {
  return (Math.round((kpc * LY_PER_KPC) / 100) * 100).toLocaleString('en');
}

/** What the panel says of the Sun's place. */
export function sunText(): string {
  const above = Math.round((Z_SUN_PC.value / 1000) * LY_PER_KPC);
  const plusMinus = Math.round((Z_SUN_PC.sigma / 1000) * LY_PER_KPC);
  return `The Sun: ${lightYears(R0_KPC)} light-years from the centre, ${String(above)} ± ${String(plusMinus)} above the midplane, going round at ${String(SUN_SPEED_KM_S)} km/s: once in about ${String(Math.round(galacticYearMyr()))} million years.`;
}

/** What the panel says of an arm picked: its name, and how far its map is measured. */
export function armText(arm: Pick<ArmOnMap, 'name' | 'extended'>): string {
  return arm.extended === null
    ? `${arm.name}: traced by the parallaxes of young stars.`
    : `${arm.name}: traced by the parallaxes of young stars, then carried on (dashed) to where it is seen edge on from the Sun.`;
}

/** The Sun's orbit on the map, a circle round the centre, and where on it the Sun was then. */
export interface OrbitOnMap {
  readonly r: number;
  readonly then: Point;
}

/** The orbit, and where the Sun was `ma` million years ago, on a steady circle. */
export function orbitOnMap(ma: number): OrbitOnMap {
  return { r: R0_KPC * SCALE, then: onMap(sunAt(ma)) };
}

/** How many times round, in words, to a tenth. */
function timesRound(n: number): string {
  return `${n.toLocaleString('en', { maximumFractionDigits: 1 })} times`;
}

/**
 * What the panel says in deep time: how far back round its orbit the Sun was, `when` being the
 * moment in words; and that the arms are today's.
 */
export function thenText(ma: number, when: string): string {
  const angle = Math.round(sunAngleBack(ma) % 360);
  return `${when}: the Sun was ${String(angle)}° back round its orbit from where it is now, and has gone round ${timesRound(orbitsSince(ma))} since, if it kept a steady circle. Where the arms were then is not known: they are drawn as they are today.`;
}
