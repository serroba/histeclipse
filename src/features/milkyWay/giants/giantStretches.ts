/**
 * What the zoom into each giant black hole tells, stretch by stretch (`giantView.ts`), its widths
 * in light-years across the view's narrower side. What each rests on is in `docs/giants.md`.
 *
 * Pure: no DOM.
 */

import { NARROW_SIDE_FOV_DEGREES } from '../../../globe/projection';
import { RADII_PER_LIGHT_YEAR } from '../galaxyViews';
import type { StretchIn } from '../heart/wayIn';
import { type Giant, yearsPerSecond } from './giants';

export interface GiantStretch extends StretchIn {
  /** Passed through, with nothing of its own to stop at. */
  readonly passed?: true;
  /** How each thing in view is known. */
  readonly known?: string;
  /** How many years pass a second for each light-year the view is wide, where its jets are what
   * moves; else its gas or stars go round. */
  readonly blows?: number;
}

/** How wide a view is from so far off, for each of its lengths: across its narrower side. */
const SIDE = 2 * Math.tan((NARROW_SIDE_FOV_DEGREES * Math.PI) / 360);

export const wideFrom = (away: number): number => away * SIDE;

/** Where the camera stands to see that wide, Earth radii from the black hole. */
export const giantStop = (wide: number): number => (wide / SIDE) * RADII_PER_LIGHT_YEAR;

export const GIANT_WAYS: Readonly<Record<string, readonly GiantStretch[]>> = {
  'ton-618': [
    {
      id: 'between',
      from: 5e6,
      stop: 3e4,
      name: 'In between',
      title: 'A point of light, and then a model',
      text: 'To every telescope TON 618 is a single point of light. From here on in, what you see is a model, worked out from that light. Keep zooming.',
      passed: true,
    },
    {
      id: 'gas',
      from: 240,
      stop: 24,
      name: 'Fast gas',
      title: 'The gas it was weighed by',
      text: 'Gas races round the black hole at some 10,500 km a second ([Shemmer et al. 2004](shemmer2004Ton618)). That speed and the quasar’s brightness are how it was weighed. How far out the gas is was never measured: about 5 light-years, if it keeps the rule found in smaller, nearer ones ([Bentz et al. 2013](bentz2013Radius)). Blue clouds come towards you, red ones go away.',
      known:
        'Seen: the gas’s light and speed, and a jet ([Li et al. 2021](li2021Ton618)). Modelled: where the gas is. Imagined: each cloud, and how the jet looks and moves.',
    },
    {
      id: 'hole',
      from: 3,
      stop: 0.46,
      name: 'Black hole',
      title: 'The black hole',
      text: 'The gas that falls in flattens into a disc so hot that it shines white, not orange. Gravity bends light round the dark middle, so you see the disc’s far side over the top of it and under it.',
      known:
        'Worked out: its mass. Modelled: the disc, its heat and the bent light. Imagined: its tilt, the streaks, the jet and the stars behind.',
    },
  ],
  'phoenix-a': [
    {
      id: 'jets',
      from: 8e6,
      stop: 1.7e5,
      name: 'Jets',
      title: 'Two jets and their bubbles',
      text: 'The black hole fires two jets into the hot gas of its cluster, and they blow bubbles in it. Radio telescopes see them reach some 30,000 to 65,000 light-years ([Akahori et al. 2020](akahori2020Phoenix)), where X-rays show hollows in the gas ([McDonald et al. 2019](mcdonald2019Phoenix)).',
      known:
        'Seen: the jets and the hollows, in radio waves and X-rays. Modelled: how long they are here. Imagined: their direction, their shape and their colour.',
      blows: 5,
    },
    {
      id: 'dust',
      from: 1000,
      stop: 62,
      name: 'Dust',
      title: 'Hidden behind dust',
      text: 'This is a quasar too, but we cannot see its light: X-rays from its centre come through thick gas and dust ([Ueda et al. 2013](ueda2013Phoenix)). Keep zooming to go through.',
      known: 'Worked out: how much is in the way. Imagined: where the dust lies, and its shape.',
    },
    {
      id: 'hole',
      from: 2.6,
      stop: 0.34,
      name: 'Black hole',
      title: 'The black hole behind the dust',
      text: 'Nobody has weighed this one directly, so how big it is here is a guess. Tap the two below: the heavier black hole has a cooler, redder disc.',
      known:
        'Worked out: how much gas falls in. Modelled: its mass, and with it the disc and the bent light; whether its gas makes a thin disc is not settled. Imagined: its tilt, the streaks, the jets and the dust behind.',
    },
  ],
  'holmberg-15a': [
    {
      id: 'stars',
      from: 2.6e5,
      stop: 3.4e4,
      name: 'Stars',
      title: 'The stars it was weighed by',
      text: 'Out to some 12,000 light-years the black hole pulls as hard as all the stars inside put together ([Mehrgan et al. 2019](mehrgan2019Holm15A)). How fast they go round is how it was weighed. Blue ones come towards you, red ones go away.',
      known: 'Seen: the stars’ light and speeds, many at once. Imagined: each star.',
    },
    {
      id: 'between',
      from: 1500,
      stop: 100,
      name: 'In between',
      title: 'Hardly a sign of it',
      text: 'X-ray telescopes find no point of light at the centre ([Russell et al. 2013](russell2013Radiative)), so little gas can be falling in. Radio telescopes see a small core and two short, faint jets ([Madrid 2021](madrid2021Holm15A)). The dot marks the place. Keep zooming.',
      passed: true,
    },
    {
      id: 'hole',
      from: 2,
      stop: 0.2,
      name: 'Black hole',
      title: 'A giant in the dark',
      text: 'So little falls in that there is no bright disc, only a thin, hot haze, as starved black holes are thought to have ([Yuan & Narayan 2014](yuanNarayan2014)). The stars behind give it away: their light bends round it.',
      known:
        'Worked out: its mass. Modelled: the bent starlight and the haze, which would glow in radio waves, not in light. Imagined: its tilt, its colour and the stars behind.',
    },
  ],
};

export function giantStretchAt(id: string, wide: number): GiantStretch | undefined {
  return GIANT_WAYS[id]?.findLast(({ from }) => wide <= from);
}

/** The stops on the way in to it, from the outside in. */
export function giantStops(id: string): readonly GiantStretch[] {
  return (GIANT_WAYS[id] ?? []).filter(({ passed }) => passed !== true);
}

/** Years that pass in each second watched in a stretch, in a view this wide. */
export function giantPace(
  { billions: [first] }: Giant,
  stretch: GiantStretch | undefined,
  wide: number,
  billion = first,
): number {
  return stretch?.blows === undefined ? yearsPerSecond(billion, wide) : stretch.blows * wide;
}
