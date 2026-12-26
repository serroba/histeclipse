/**
 * Objects people have heard of, beyond the Galaxy (#1938): where each is, how far, and why it
 * matters, every figure from the paper that measured it, linked as `[Label](sourceId)`. A
 * selection, not a sample: the DESI points are the sample.
 *
 * Each is placed by its measured redshift, as the expansion model turns it into a distance today
 * (comoving), as the survey's points are. Where papers disagree on a figure, each estimate is
 * kept with its method and source, and none is chosen.
 *
 * Pure: no DOM.
 */

import { TODAY, ageAtScale, comovingDistance } from '../../astro/expansion';
import { WIND_IDS, WINDS, type WindId } from '../../data/galaxyWinds';
import { ACTIVE_GALAXIES } from './famousActiveGalaxies';
import { HEAVY_BLACK_HOLES } from './famousBlackHoles';
import { BURSTS } from './famousBursts';
import { LENSES } from './famousLenses';
import { SHOWPIECES } from './famousShowpieces';
import { NEAR_CLUSTERS } from './famousNearClusters';
import { STRUCTURES } from './famousStructures';
import type { Target } from './galaxyViews';

/** What it is, each drawn with its own marker and named in the legend. */
export type FamousKind =
  'black-hole' | 'quasar' | 'lens' | 'cluster' | 'structure' | 'galaxy' | 'burst' | 'field';

export const FAMOUS_KINDS: Readonly<Record<FamousKind, { label: string; meaning: string }>> = {
  'black-hole': {
    label: 'Black hole',
    meaning:
      'A giant black hole at the heart of a galaxy. Its card says how it was weighed, or guessed at.',
  },
  quasar: {
    label: 'Quasar',
    meaning: 'Gas falling into a giant black hole, shining brighter than its whole galaxy.',
  },
  lens: {
    label: 'Gravitational lens',
    meaning:
      'A galaxy or cluster whose gravity bends the light of something far behind it into arcs, rings or copies.',
  },
  cluster: {
    label: 'Galaxy cluster',
    meaning:
      'Hundreds to thousands of galaxies held together by gravity, in hot gas and far more dark matter.',
  },
  structure: {
    label: 'Larger structure',
    meaning:
      'A supercluster, wall or void: the web of galaxies at its largest. The dashed circle shows how far across it is, not its shape.',
  },
  galaxy: {
    label: 'Galaxy or group',
    meaning: 'A galaxy or small group of galaxies with a remarkable shape or an active centre.',
  },
  burst: {
    label: 'Cosmic burst',
    meaning:
      'A brief flash of radio waves or gamma rays from another galaxy. The marker shows where it came from.',
  },
  field: {
    label: 'Deep field',
    meaning:
      'A tiny patch of sky looked at for days, full of galaxies at every distance. The marker stands for the whole line of sight.',
  },
};

/** How a lens's images lie round it, for the card's drawing: never a photo. */
export type LensShape = 'cross' | 'ring' | 'arcs' | 'horseshoe' | 'arc';

/** One published value of a figure papers disagree on. */
interface Estimate {
  /** As printed, in words: "66 billion Suns". */
  readonly value: string;
  /** How it was found, and how directly: "from the speed of gas round it (Hβ line)". */
  readonly method: string;
  /** Cited, `[Label](sourceId)`. */
  readonly source: string;
}

export interface FamousObject {
  /** Its part of the `cosmos=famous-…` link. */
  readonly id: string;
  readonly name: string;
  readonly kind: FamousKind;
  /** Equatorial coordinates in degrees, J2000. */
  readonly ra: number;
  readonly dec: number;
  readonly redshift: number;
  /** Cited, `[Label](sourceId)`: where the position and the redshift come from. */
  readonly measured: string;
  /** The question it answers, for a newcomer. */
  readonly question: string;
  /** What it is and why it matters, in everyday words, with its figures cited. */
  readonly story: string;
  /** For a galaxy in Smethurst et al., the measurement on the Milky Way scale. */
  readonly wind?: WindId;
  /** For a lens: what lies behind it, whose light it bends, and how its images lie. Placed at the
   * lens, the thing in front. */
  readonly lensed?: {
    readonly name: string;
    readonly redshift: number;
    readonly shape: LensShape;
  };
  /** For a structure: how far across it is today, in millions of light-years, drawn round it as
   * a dashed circle. */
  readonly diameterMly?: number;
  /** Where estimates disagree: each figure with every estimate. */
  readonly estimates?: readonly {
    readonly quantity: string;
    readonly values: readonly Estimate[];
  }[];
  /** Something to do in the view, after "Try it:". */
  readonly tryIt: string;
}

/** The same measurement drives both the landmark and the comparison. */
export function windGalaxy(wind: WindId): FamousObject {
  const { name, sdss, ra, dec, redshift, speedKmS, reachKpc } = WINDS[wind];
  return {
    id: `smethurst-${wind}`,
    wind,
    name,
    kind: 'galaxy',
    ra,
    dec,
    redshift,
    measured: 'Position and redshift from [Smethurst et al. 2021](smethurst2021), Table 1.',
    question: `How far does the wind from ${name}’s centre reach?`,
    story: `${name} is a nickname for the spiral galaxy SDSS ${sdss}. Light from ionised oxygen traces a wind out to ${String(reachKpc)} kiloparsecs from its active centre. The gas reaches an estimated top speed of ${speedKmS.toLocaleString('en')} km/s ([Smethurst et al. 2021](smethurst2021), Table 2).`,
    tryIt: 'Compare this wind with the other three on the scale of the Milky Way.',
  };
}

/** Nearest first, as the list offers them. */
export const FAMOUS: readonly FamousObject[] = (
  [
    ...LENSES,
    ...STRUCTURES,
    ...NEAR_CLUSTERS,
    ...BURSTS,
    ...SHOWPIECES,
    ...HEAVY_BLACK_HOLES,
    ...ACTIVE_GALAXIES,
    ...WIND_IDS.map(windGalaxy),
    {
      id: '3c-48',
      name: '3C 48',
      kind: 'quasar',
      ra: 24.42208144,
      dec: 33.15975949,
      redshift: 0.3675,
      measured:
        'Position from [NED](nasaIpacNed). Redshift 0.3675, measured by [Greenstein & Matthews (1963)](greensteinMatthews1963) and quoted by [Matthews & Sandage (1963)](matthewsSandage1963).',
      question: 'What were the first quasars, and why did they puzzle astronomers?',
      story:
        'In 1963 a radio source turned out to be a faint point of light that looked like a star, yet changed its brightness within a year and gave off far more light than any galaxy then known ([Matthews & Sandage 1963](matthewsSandage1963)). Its light was stretched by a third on its way to us ([Greenstein & Matthews 1963](greensteinMatthews1963)): it was not a star in our Galaxy but something very far away. It became one of the first quasars.',
      tryIt:
        'Zoom out until the survey’s galaxies fill the screen. 3C 48 sits among them, nearer than most of the survey’s quasars.',
    },
    {
      id: 'phoenix-a',
      name: 'Phoenix A',
      kind: 'black-hole',
      ra: 356.183268,
      dec: -42.717757,
      redshift: 0.596,
      measured:
        'Position of the Phoenix Cluster from [NED](nasaIpacNed). Redshift 0.596 ± 0.002 from [McDonald et al. (2012)](mcdonald2012Phoenix).',
      question: 'How big can a black hole get?',
      story:
        'Phoenix A is the black hole in the central galaxy of the Phoenix Cluster, a crowd of galaxies wrapped in hot gas. That gas is cooling and falling in fast, some 3,820 Suns’ worth a year, and the galaxy at the centre is making about 740 Suns of new stars a year, among the most of any galaxy near us ([McDonald et al. 2012](mcdonald2012Phoenix)). No one has weighed the black hole directly; the guesses below come from how big such black holes usually are, and from models.',
      estimates: [
        {
          quantity: 'Mass of the black hole',
          values: [
            {
              value: 'about 18 billion Suns (between 6 and 43 billion)',
              method:
                'from the mass of its galaxy’s stars and the usual ratio between the two; the authors call it highly uncertain',
              source: '[McDonald et al. 2012](mcdonald2012Phoenix), Supplementary Information',
            },
            {
              value: 'perhaps more than 100 billion Suns',
              method:
                'a model of black holes grown by the cluster’s hot gas, which the authors suggest Phoenix might fit; a scenario, not a measurement',
              source: '[Brockamp et al. 2016](brockamp2016)',
            },
          ],
        },
      ],
      tryIt:
        'Zoom to it, then out until the survey’s galaxies fill the screen: a whole cluster of galaxies, around the heaviest black hole guessed at here, is one point among them.',
    },
    {
      id: 'twin-quasar',
      name: 'Twin Quasar',
      kind: 'quasar',
      ra: 150.33622,
      dec: 55.898794,
      redshift: 1.4165,
      measured: 'Position and redshift of the quasar (SBS 0957+561) from [NED](nasaIpacNed).',
      question: 'Can gravity bend light like a lens?',
      story:
        'In 1979 two quasars 5.7 arcseconds apart, the same brightness and the same redshift, turned out to be one quasar seen twice: a galaxy between us and it bends its light along two paths ([Walsh, Carswell & Weymann 1979](walsh1979)). It was the first gravitational lens found, as Einstein’s gravity predicted. One path is longer than the other, so when the quasar flickers, one image flickers 417 ± 3 days after the other ([Kundić et al. 1997](kundic1997)).',
      tryIt:
        'Zoom to it and look back towards the Milky Way: the galaxy that bends its light lies on that line, about a third of the way home, though it is not marked here.',
    },
    {
      id: 'ton-618',
      name: 'TON 618',
      kind: 'quasar',
      ra: 187.1040249,
      dec: 31.47711922,
      redshift: 2.219,
      measured:
        'Position from [NED](nasaIpacNed). Redshift 2.219 from [Shemmer et al. (2004)](shemmer2004Ton618), Table 1.',
      question: 'How big can a black hole get?',
      story:
        'TON 618 is a quasar: gas falling into a black hole, glowing as it goes. The gas round its black hole moves at about 10,500 km a second ([Shemmer et al. 2004](shemmer2004Ton618)), which makes its black hole one of the heaviest ever estimated.',
      estimates: [
        {
          quantity: 'Mass of the black hole',
          values: [
            {
              value: 'about 66 billion Suns',
              method:
                'from the speed of gas round it (the width of its Hβ line) and its brightness',
              source: '[Shemmer et al. 2004](shemmer2004Ton618), Table 2',
            },
            {
              value: 'about 41 billion Suns',
              method:
                'the same measurement, worked out with a different calibration; not an independent weighing',
              source: '[Ge et al. 2019](ge2019CivBlueshift), Table 2',
            },
          ],
        },
      ],
      tryIt:
        'Zoom to it, then pick Phoenix A from the list: two of the heaviest black holes here, guessed at in different ways.',
    },
    {
      id: 'apm-08279-5255',
      name: 'APM 08279+5255',
      kind: 'quasar',
      ra: 127.9237129,
      dec: 52.754865,
      redshift: 3.911,
      measured:
        'Position from [NED](nasaIpacNed). Redshift 3.911 from its carbon monoxide gas, [Riechers et al. (2009)](riechers2009Apm).',
      question: 'Is there water in the early universe?',
      story:
        'Found in 1998 as seemingly the brightest object known ([Irwin et al. 1998](irwin1998Apm)), this quasar is magnified by a galaxy in front of it, which acts as a lens. Around its black hole is a vast cloud of gas holding some 25,000 Suns of water vapour, seen as its light set out 12 billion years ago ([Bradford et al. 2011](bradford2011Apm)).',
      estimates: [
        {
          quantity: 'How much the lens magnifies it',
          values: [
            {
              value: 'about 100 times',
              method: 'its starlight and hot dust, from a lens model fitted to Keck images',
              source: '[Egami et al. 2000](egami2000Apm)',
            },
            {
              value: 'about 4 times',
              method: 'its cold gas, from a sharper radio image; later papers adopt this',
              source: '[Riechers et al. 2009](riechers2009Apm)',
            },
          ],
        },
      ],
      tryIt:
        'Pick TON 618 from the list, then this one again: this light set out more than a billion years earlier.',
    },
    {
      id: 'j0313-1806',
      name: 'J0313−1806',
      kind: 'quasar',
      ra: 48.43266667,
      dec: -18.11011111,
      redshift: 7.642,
      measured: 'Position and redshift from [Wang et al. (2021)](wang2021J0313), Table 1.',
      question: 'How soon after the Big Bang were there giant black holes?',
      story:
        'The most distant quasar known, found in 2021: we see it as it was about 670 million years after the Big Bang. Its black hole already weighed 1.6 ± 0.4 billion Suns, and its gas shone 36 trillion times as bright as the Sun ([Wang et al. 2021](wang2021J0313)). Growing so big so soon is hard to explain.',
      tryIt:
        'Zoom to it, then out until the survey’s galaxies thin away: it is far beyond them, near the edge of what we can see.',
    },
  ] satisfies FamousObject[]
).sort((a, b) => a.redshift - b.redshift);

/** How far it is today, in millions of light-years, from its redshift. */
export function famousDistanceMly(item: Pick<FamousObject, 'redshift'>): number {
  return comovingDistance(item.redshift) * 1000;
}

/** How long its light has travelled to us, in billions of years. */
export function lookbackGyr(item: Pick<FamousObject, 'redshift'>): number {
  return TODAY - ageAtScale(1 / (1 + item.redshift));
}

/** Its selection's key, as `cosmos=` carries it. */
export function famousKey(item: Pick<FamousObject, 'id'>): string {
  return 'famous-' + item.id;
}

export function famousByKey(key: string | null): FamousObject | undefined {
  return key?.startsWith('famous-') === true
    ? FAMOUS.find((item) => famousKey(item) === key)
    : undefined;
}

/** Where the camera stands for it: a third of its distance beyond it, looking back at Earth. */
export function famousTarget(item: FamousObject): Target {
  const distanceMly = famousDistanceMly(item);
  return { ra: item.ra, dec: item.dec, distanceMly, standOff: distanceMly / 3 };
}
