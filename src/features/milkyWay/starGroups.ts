/**
 * Four kinds of star to pick from the chart of the measured stars (#2341): stars like the Sun,
 * orange giants, hot blue stars and red dwarfs. Each is a box on the chart: a range of colour
 * (the B−V index, which is temperature) and a range of light given off, in times the Sun's
 * visible light. The file has no star's class, so the boxes stand for the classes: the colours
 * at which one class of dwarf gives way to the next are Pecaut & Mamajek's (2013, table 5: dwarfs'
 * colours), the giants' red limit is Perryman et al.'s (1995, §3.3: the branch ends at
 * B−V about 1.6, its clump at about 1.0 and absolute magnitude 1.0), and the light is cut where
 * the chart has a gap between its dwarfs and its giants.
 *
 * Worked out once for each star when its file arrives; a pick then changes one number in the
 * stars' shader (`starsShader.ts`).
 *
 * Pure.
 */

import { absoluteMagnitude, type NearbyStars, type StarPoints } from '../../data/nearbyStars';
import type { NamedStar } from '../../data/starNames';
import { STAR_KINDS, type StarKind } from '../../state/slices/galaxy';

/** The Sun's absolute V magnitude (IAU 2015 nominal: 4.83 in V), as `starLight.ts` has it. */
const SUN_ABSOLUTE = 4.83;

/** The absolute V magnitude of a star giving off `times` the Sun's visible light. */
export function absoluteOf(times: number): number {
  return SUN_ABSOLUTE - 2.5 * Math.log10(times);
}

/** A box on the chart: B−V from `bv[0]` up to `bv[1]`, light from `light[0]` up to `light[1]`
 * times the Sun's. */
export interface StarGroup {
  readonly id: StarKind;
  /** As its button reads. */
  readonly label: string;
  /** As a count of them reads: "5,589 stars like the Sun". */
  readonly counted: string;
  readonly bv: readonly [number, number];
  readonly light: readonly [number, number];
  /** The cut in plain words, after the count. */
  readonly cut: string;
}

/** B−V where class G begins (G0V 0.59) and where it gives way to class K (G9V 0.78, K0V 0.82). */
const G_FROM = 0.6;
const G_TO = 0.8;
/** B−V at the red limit of the giants' branch in Hipparcos's own chart (Perryman et al. 1995). */
const K_GIANTS_TO = 1.6;
/** B−V where class M begins among dwarfs (K9V 1.418, M0V 1.431). */
const M_FROM = 1.42;
/** B−V of class A0V (9,700 K), the colour of Vega: classes O and B are below it. */
const B_TO = 0;

export const STAR_GROUPS: readonly StarGroup[] = [
  {
    id: 'sun-like',
    label: 'Stars like the Sun',
    counted: 'stars like the Sun',
    bv: [G_FROM, G_TO],
    light: [0.4, 2.5],
    cut: 'yellow as the Sun is (class G) and giving off between 0.4 and 2.5 times its light',
  },
  {
    id: 'orange-giants',
    label: 'Orange giants',
    counted: 'orange giants',
    bv: [G_TO, K_GIANTS_TO],
    light: [10, Infinity],
    cut: 'cooler than the Sun, yellow-orange to orange (late class G and class K), yet giving off more than 10 times its light: swollen stars near the end of their lives',
  },
  {
    id: 'hot-blue',
    label: 'Hot blue stars',
    counted: 'hot blue stars',
    bv: [-Infinity, B_TO],
    light: [10, Infinity],
    cut: 'bluer and hotter than Vega (classes O and B: above about 9,700 kelvin) and giving off more than 10 times the Sun’s light',
  },
  {
    id: 'red-dwarfs',
    label: 'Red dwarfs',
    counted: 'red dwarfs',
    bv: [M_FROM, Infinity],
    light: [0, 1 / 20],
    cut: 'red (class M) and giving off less than a twentieth of the Sun’s visible light',
  },
];

/** Which group a star of this colour and absolute magnitude is in: 1 to 4 in the order of
 * `STAR_GROUPS`, or 0 for none. A star whose colour was not measured is in none. */
export function groupOf(bv: number | null, absolute: number): number {
  if (bv === null) return 0;
  return (
    STAR_GROUPS.findIndex(
      ({ bv: [bluest, reddest], light: [least, most] }) =>
        bv >= bluest &&
        bv < reddest &&
        // More light is a smaller magnitude.
        absolute < absoluteOf(least) &&
        absolute >= absoluteOf(most),
    ) + 1
  );
}

/** Each star's group, in the order of the file: what the shader lights a pick by. */
export function starGroups(stars: NearbyStars['stars']): Float32Array {
  const groups = new Float32Array(stars.length);
  stars.forEach(([, , parallax, vmag, bv], k) => {
    groups[k] = groupOf(bv, absoluteMagnitude(vmag, parallax));
  });
  return groups;
}

/** The number a pick is to the shader: the group's place in `STAR_GROUPS`, from 1; 0 for none. */
export function groupNumber(kind: StarKind | null): number {
  return kind === null ? 0 : STAR_KINDS.indexOf(kind) + 1;
}

/** What the file holds of one group. */
export interface GroupFound {
  readonly count: number;
  /** Light-years to its farthest star, 0 where it has none. */
  readonly farthest: number;
  /** Its best-known stars: those the IAU has named, the brightest in our sky first. */
  readonly names: readonly string[];
}

/** How many names a group's sentence gives. */
const NAMED = 4;

/**
 * What the file holds of each group, in the order of `STAR_GROUPS`: `groups` and `positions`
 * (light-years from the Sun) are a star each in the file's order. Its rows are the brightest
 * first, and `named` is in its order, so a group's first names are its brightest stars.
 */
export function groupsFound(
  groups: Float32Array,
  { positions }: Pick<StarPoints, 'positions'>,
  named: readonly NamedStar[],
): readonly GroupFound[] {
  const found = STAR_GROUPS.map(() => ({ count: 0, farthest: 0, names: [] as string[] }));
  groups.forEach((group, k) => {
    const into = found[group - 1];
    if (into === undefined) return;
    const [x = 0, y = 0, z = 0] = positions.subarray(k * 3, k * 3 + 3);
    into.count += 1;
    into.farthest = Math.max(into.farthest, Math.hypot(x, y, z));
  });
  for (const { index, name, shown } of named) {
    const into = found[(groups[index] ?? 0) - 1];
    if (into !== undefined && into.names.length < NAMED) into.names.push(shown ?? name);
  }
  return found;
}

const listed = (names: readonly string[]): string =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1) ?? ''}`;

/** Light-years to the ten, as a sentence gives a distance. */
const tens = (lightYears: number): string => (Math.ceil(lightYears / 10) * 10).toLocaleString('en');

/**
 * A group's count and one sentence: how many the file holds, the cut in plain words, its best
 * known, and how far the farthest is. Of the red dwarfs it says what Hipparcos missed.
 */
export function groupSaid(group: StarGroup, found: GroupFound): string {
  const count = `${found.count.toLocaleString('en')} ${group.counted}`;
  if (found.count === 0) return `No ${group.counted} among the stars measured: ${group.cut}.`;
  const are = found.names.length === 1 ? 'is' : 'are';
  const known = found.names.length === 0 ? '' : ` ${listed(found.names)} ${are} among them.`;
  const reach =
    group.id === 'red-dwarfs'
      ? ` None is farther than ${tens(found.farthest)} light-years: Hipparcos measured few stars this faint, though about 7 in 10 of the stars nearest the Sun are red dwarfs ([Henry et al. 2006](henry2006)).`
      : ` The farthest is ${tens(found.farthest)} light-years away.`;
  return `${count}: ${group.cut}.${known}${reach}`;
}

/** Whom to credit for the kinds, at the foot of the Stars topic (`citedText`). */
export const GROUPS_SOURCES =
  'Kinds of star: the colour of each class from [Pecaut & Mamajek 2013](pecautMamajek2013); the giants’ branch from [Perryman et al. 1995](perryman1995); how many red dwarfs are near the Sun from [Henry et al. 2006](henry2006).';
