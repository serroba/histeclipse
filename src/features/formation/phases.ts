/**
 * What the formation clock says happened, and when (#1218): from the Solar System's first solids,
 * through Earth growing and Theia's strike, the Moon gathering, Earth cooling and getting its
 * ocean (#1731), to the oldest evidence and the Hadean's end. Where the
 * studies disagree (how fast Earth grew, how the impact went, how fast the Moon gathered, how long
 * its magma ocean lasted), it says so and cites each side.
 *
 * The phases before the impact are timed from the first solids, so their place on the clock
 * depends on when the impact struck: the reader's choice.
 *
 * Pure.
 */

import { APPROACH, FIRST_SOLIDS_MA } from '../../deepTime/formationClock';
import { COOLING_CHOICES, DEFAULT_COOLING_MODEL, type CoolingModel } from '../../deepTime/cooling';
import { OLDEST_WATER_ZIRCON_MA } from '../../deepTime/sketch';
import { DEFAULT_THEIA_MODEL, type TheiaModel } from '../../deepTime/theia';
import { RAIN_YEARS } from './coolingModel';
import { BOILINGS } from './oceanBoiling';
import type { SourceId } from '../../sources/registry';
import { phase, type EventPhase } from '../ownTime';

const HOUR = 3600;
const DAY = 86_400;
const YEAR = 365.25 * DAY;
const MYR = 1e6 * YEAR;

/** The phases before the impact, `fromSolids` turning millions of years since the first solids
 * into seconds since the impact. */
function beforeImpact(fromSolids: (myr: number) => number): readonly EventPhase[] {
  return [
    phase(
      'first-solids',
      fromSolids(0),
      'The first solids',
      'Round the young Sun, a disc of gas and dust. The first solids to condense, grains now found in meteorites, are 4,567.3 million years old: the Solar System’s time zero.',
      ['connelly2012'],
    ),
    phase(
      'planetesimals',
      fromSolids(0.1),
      'Dust to planetesimals',
      'Dust sticks into pebbles, and pebbles gather into planetesimals, kilometres to hundreds of kilometres across. Within about a million years Jupiter’s core has grown, and keeps the disc’s inner part, where Earth forms, apart from its outer part.',
      ['kruijer2017'],
    ),
    phase(
      'embryos',
      fromSolids(1),
      'Embryos',
      'Planetesimals merge into embryos the size of the Moon or Mars. Mars itself reaches half its size within about two million years: an embryo that never grew into a full planet.',
      ['dauphas2011'],
    ),
    phase(
      'earth-grows',
      fromSolids(2),
      'Earth grows: how fast is argued',
      'Fast: Earth sweeps up pebbles drifting through the gas, and has most of its mass within a few million years ([Johansen et al.](johansen2021); [Schiller et al.](schiller2018), from calcium isotopes). Slow: embryos collide in giant impacts over tens of millions of years ([Chambers & Wetherill](chambersWetherill1998)), as the tungsten isotopes of Earth’s core suggest ([Kleine et al.](kleine2009)).',
      ['johansen2021', 'schiller2018', 'chambersWetherill1998', 'kleine2009'],
    ),
    phase(
      'gas-gone',
      fromSolids(4),
      'The gas is gone',
      'The magnetism the disc’s gas left in meteorites says the gas had gone within about four million years. Whatever Earth had not gathered by then, it gathers by collisions.',
      ['wang2017'],
    ),
  ];
}

/** Theia's strike and the Moon gathering: timed from the impact. */
const FROM_IMPACT: readonly EventPhase[] = [
  phase(
    'impact',
    0,
    'The giant impact: how it went is argued',
    'In the canonical case, Theia strikes a glancing blow; its core sinks into Earth’s, and molten and vaporised rock is thrown into orbit ([Canup & Asphaug](canup2001)). The Moon’s isotopes match Earth’s too closely for that, so others are argued: a fast-spinning Earth ([Ćuk & Stewart](cuk2012)), two half-Earths ([Canup](canup2012)), a vaporised, doughnut-shaped synestia ([Lock et al.](lock2018)), or many smaller hits ([Rufu et al.](rufu2017)).',
    ['canup2001', 'zhang2012', 'cuk2012', 'canup2012', 'lock2018', 'rufu2017'],
  ),
  phase(
    'disc',
    2 * HOUR,
    'A disc of debris',
    'What stays in orbit settles into a disc of molten and vaporised rock within a few Earth radii, inside the distance where Earth’s tides would pull a moon apart. Earth spins in about five hours. Some of Theia may still lie at the base of Earth’s mantle, as its two large low-velocity provinces ([Yuan et al.](yuan2023)).',
    ['canup2004', 'yuan2023'],
  ),
  phase(
    'moon-gathers',
    DAY,
    'The Moon gathers: how fast is argued',
    'Within hours, thrown straight into orbit ([Kegerreis et al.](kegerreis2022)); over a month to a year, from the disc ([Ida, Canup & Stewart](ida1997)); or over about a century, as the disc inside the tidal limit spreads out ([Salmon & Canup](salmon2012)). It forms close, a few Earth radii away, so it fills many times as much of the sky as today, and moves outward as its tides slow Earth’s spin.',
    ['kegerreis2022', 'ida1997', 'salmon2012', 'canup2004'],
  ),
  phase(
    'rock-vapour',
    100 * YEAR,
    'Clouds of rock',
    'Earth is wrapped in an atmosphere of vaporised rock, its clouds at about 2,500 K raining molten rock at about a metre a day; it cools and condenses within about a thousand years ([Zahnle et al.](zahnle2007)), under two thousand ([Sleep et al.](sleep2001)). Earth keeps its water through the impact, as steam ([Zahnle et al.](zahnle2007)).',
    ['zahnle2007', 'sleep2001'],
  ),
  phase(
    'magma-ocean',
    1000 * YEAR,
    'Earth’s magma ocean, under steam: how long it lasts is argued',
    'Earth is molten to a great depth, its surface at about 1,800 to 2,000 K ([Sleep](sleep2010)), under steam and carbon dioxide that hold the heat in. With little air over it, the melt freezes in about ten thousand years ([Lichtenberg et al.](lichtenberg2021); [Monteux et al.](monteux2016)); under steam, in about a million and a half ([Lebrun et al.](lebrun2013)) or two ([Zahnle et al.](zahnle2007)); under thick steam, about four ([Hamano et al.](hamano2013)). The clock follows the choice on the rail.',
    ['lebrun2013', 'zahnle2007', 'hamano2013', 'lichtenberg2021', 'monteux2016', 'sleep2010'],
  ),
  phase(
    'moon-recedes',
    1e4 * YEAR,
    'The Moon draws away: how fast is argued',
    'The tides the Moon raises on Earth slow Earth’s spin and push the Moon outward. With Earth’s mantle molten, the tides were strong: some put the Moon 30 to 40 Earth radii out within millions of years ([Zahnle et al.](zahnle2015); [Farhat et al.](farhat2025)), others only 7 to 9 by the time the magma ocean froze ([Korenaga](korenaga2023)). Drawn between them, about 15 by ten million years; today it is 60.',
    ['zahnle2015', 'farhat2025', 'korenaga2023'],
  ),
  phase(
    'moon-crust',
    3 * MYR,
    'The Moon’s crust: how long it took is argued',
    'The Moon is molten too. As its magma ocean cools, light rock floats up into the pale crust of its highlands. Mostly solid within about ten million years ([Elkins-Tanton et al.](elkinsTanton2011)), or, under an insulating crust, about two hundred million ([Maurice et al.](maurice2020)).',
    ['elkinsTanton2011', 'maurice2020'],
  ),
];

/** Earth cooling, timed from when its surface freezes, `freeze` seconds after the impact. */
function cooling(freeze: number): readonly EventPhase[] {
  return [
    phase(
      'crust',
      freeze / 10,
      'A crust closes over the melt',
      'As the melt cools, a thin crust forms at about 2,000 K ([Sleep et al.](sleep2001)), breaking up and sinking at first, until it holds. Drawn as rafts that grow and join; their shapes are invented.',
      ['sleep2001'],
    ),
    phase(
      'rain',
      freeze,
      'The steam rains out',
      'With the surface frozen, the steam condenses (below about 1,800 K under that much water) and rains at about a metre a year until the oceans are back ([Zahnle et al.](zahnle2007)). Today’s oceans are 270 bar of steam ([Zahnle et al.](zahnle2010)), so about 2.7 kilometres of rain: a few thousand years, as after an impact that boils the ocean ([Sleep](sleep2010)).',
      ['zahnle2007', 'zahnle2010', 'sleep2010'],
    ),
    phase(
      'hot-ocean',
      freeze + RAIN_SECONDS,
      'A hot ocean under carbon dioxide',
      'The ocean lies under about a hundred bar of carbon dioxide that holds it near 500 K, about 230 °C, liquid under that pressure ([Zahnle et al.](zahnle2007); [Sleep et al.](sleep2001)); salty, from the salt the steam had carried ([Zahnle et al.](zahnle2010)). It may have been larger than today’s ([Korenaga](korenaga2021)).',
      ['zahnle2007', 'sleep2001', 'zahnle2010', 'korenaga2021'],
    ),
  ];
}

/** Where the water came from, and the ocean turning mild: timed from the impact. */
const WATER_AND_MILD: readonly EventPhase[] = [
  phase(
    'water-source',
    10 * MYR,
    'Where the water came from: argued',
    'Most of it, many say, came while Earth grew, in water-rich bodies from the outer asteroid belt ([Morbidelli et al.](morbidelli2000)), about 2% of Earth in carbonaceous-chondrite rock ([Marty](marty2012)), most of it before the giant impact ([Greenwood et al.](greenwood2018)). Others give a late veneer, about half a percent of Earth’s mass added after its core formed, much of its hydrogen ([Wang & Becker](wangBecker2013)); or Earth’s own rock ([Piani et al.](piani2020)). Comets brought at most about 5%, likely far less ([Bekaert et al.](bekaert2020)).',
    ['morbidelli2000', 'marty2012', 'greenwood2018', 'wangBecker2013', 'piani2020', 'bekaert2020'],
  ),
  phase(
    'mild',
    20 * MYR,
    'The ocean cools: how fast is argued',
    'Carbon dioxide goes into the sea floor and down into the mantle, and the ocean cools: within about ten million years if the sea floor sinks fast, many tens of millions if not ([Zahnle et al.](zahnle2007)); over 20 to 120 million ([Sleep](sleep2010)). Under a Sun only about 70% as bright as today’s, some models then freeze it over, near 259 K by 4.3 billion years ago ([Kadoya et al.](kadoya2020); [Sleep & Zahnle](sleepZahnle2001)). Drawn mild by twenty million years.',
    ['zahnle2007', 'sleep2010', 'kadoya2020', 'sleepZahnle2001'],
  ),
];

/** The oldest evidence, and the impacts that kept coming: dated, timed from an impact at `impactMa`. */
function evidence(impactMa: number, afterOcean: number): readonly EventPhase[] {
  const at = (ma: number): number => (impactMa - ma) * MYR;
  const zircon = at(OLDEST_WATER_ZIRCON_MA);
  return [
    phase(
      'oldest-water',
      // A zircon older than the impact (the young date) is said as the ocean forms.
      Math.max(zircon, afterOcean),
      'The oldest sign of water',
      `A zircon from the Jack Hills of Western Australia, 4,404 million years old, grew from rock altered by liquid water near the surface ([Wilde et al.](wilde2001)); zircons through to 4,000 million suggest a temperate surface ([Valley et al.](valley2002)), though not how warm ([Sleep](sleep2010)).${zircon < afterOcean ? ' With the impact dated as on the rail, this zircon is older than the impact: the camps disagree on what the dates measure.' : ''}`,
      ['wilde2001', 'valley2002', 'sleep2010', 'catlingZahnle2020'],
    ),
    phase(
      'hydrosphere',
      at(4300),
      'Water at the surface',
      'Zircons from 4,280 to 3,910 million years old keep oxygen from rock altered by liquid water near the surface: a hydrosphere by 4,300 million years ago ([Mojzsis et al.](mojzsis2001)).',
      ['mojzsis2001'],
    ),
    phase(
      'bombardment',
      at(4200),
      'The impacts keep coming: how many is argued',
      'Bodies over 400 to 500 km across would boil the whole ocean, which then rains back over a few thousand years ([Sleep](sleep2010); [Sleep et al.](sleep1989)): from none to four such, before about 3,800 million years ago ([Zahnle et al.](zahnle2007)); oceans boiled again and again until about 4,000 million ([Marchi et al.](marchi2014)). Whether a late spike of impacts came 4,200 to 3,500 million years ago ([Bottke & Norman](bottkeNorman2017)) or the impacts only waned ([Boehnke & Harrison](boehnkeHarrison2016); [Morbidelli et al.](morbidelli2018)) is argued. Drawn: an impact boiling the ocean here, and another later, at dates invented.',
      [
        'sleep2010',
        'sleep1989',
        'zahnle2007',
        'marchi2014',
        'bottkeNorman2017',
        'boehnkeHarrison2016',
        'morbidelli2018',
      ],
    ),
    phase(
      'ocean-boils-again',
      at(BOILINGS[1]?.ma ?? 4100),
      'The ocean boiled away, and raining back',
      'Another body some 400 to 500 km across strikes: the ocean boils off into steam, the rock under it bared and hot, and the steam then rains back at about a metre a year, as hot rain near 350 °C, the surface clement again in a few thousand years ([Sleep](sleep2010)). Any life then would have had to survive deep in the rock ([Sleep et al.](sleep1989)). Oceans boiled like this until about 4,000 million years ago ([Marchi et al.](marchi2014)). The date is invented; the boiling, a few thousand years, is drawn over a few seconds.',
      ['sleep2010', 'sleep1989', 'marchi2014'],
    ),
    phase(
      'oldest-rocks',
      at(4035),
      'The oldest rocks, and the Hadean’s end',
      'The Acasta Gneiss of northwestern Canada, 4,000 to 4,030 million years old, is the oldest rock known ([Bowring & Williams](bowringWilliams1999)); the Hadean ends 4,031 million years ago ([Cohen et al.](cohen2013)). Land stood above the ocean perhaps only as islands ([Korenaga](korenaga2021)).',
      ['bowringWilliams1999', 'cohen2013', 'korenaga2021'],
    ),
  ];
}

/** Seconds the steam takes to rain out. */
const RAIN_SECONDS = RAIN_YEARS * YEAR;

/**
 * The phases for an impact at `impactMa`, Earth's surface freezing as `cool` has it; those before
 * the impact are timed from the first solids, the oldest evidence by its date. In time order.
 */
export function formationPhases(
  impactMa: number,
  theia: TheiaModel = DEFAULT_THEIA_MODEL,
  cool: CoolingModel = DEFAULT_COOLING_MODEL,
): readonly EventPhase[] {
  const before = FIRST_SOLIDS_MA - impactMa;
  const freeze = COOLING_CHOICES[cool].years * YEAR;
  return [
    ...beforeImpact((myr) => (myr - before) * MYR),
    coming(theia),
    ...FROM_IMPACT,
    ...cooling(freeze),
    ...WATER_AND_MILD,
    ...evidence(impactMa, freeze + RAIN_SECONDS),
  ].sort((a, b) => a.from - b.from);
}

/**
 * The moments its play lingers at to be read (#1731), seconds since the impact: from the crust
 * closing over the melt to the oldest rocks.
 */
export function formationLingers(
  phases: readonly EventPhase[],
  firstIcyStrike: number | null = null,
): readonly number[] {
  const keys = new Set([
    'crust',
    'rain',
    'hot-ocean',
    'water-source',
    'mild',
    'oldest-water',
    'hydrosphere',
    'bombardment',
    'ocean-boils-again',
    'oldest-rocks',
  ]);
  const at = phases.filter((each) => keys.has(each.id)).map((each) => each.from);
  // The delivered water's first icy strike on the ocean (#1732).
  return (firstIcyStrike === null ? at : [...at, firstIcyStrike]).sort((a, b) => a - b);
}

/** How Theia comes in, in the scenario chosen (#1220). */
const COMING: Readonly<Record<TheiaModel, { readonly words: string; readonly source: SourceId }>> =
  {
    canonical: {
      words: 'A body about the size of Mars, Theia, comes in on a grazing path.',
      source: 'canup2001',
    },
    fastSpin: {
      words:
        'A smaller body, a few hundredths of Earth’s mass, comes in fast at an Earth spinning in two to three hours.',
      source: 'cuk2012',
    },
    halfEarths: {
      words:
        'A body about as large as the proto-Earth itself, each about half Earth’s mass, comes in slowly.',
      source: 'canup2012',
    },
    synestia: {
      words:
        'A body comes in hard and fast, with energy and spin enough to vaporise much of Earth.',
      source: 'lock2018',
    },
    manyHits: {
      words:
        'The first of a series of smaller bodies, each a few hundredths of Earth’s mass, comes in.',
      source: 'rufu2017',
    },
    immediate: {
      words: 'A body about the size of Mars, Theia, comes in on a grazing path.',
      source: 'kegerreis2022',
    },
  };

/** Theia coming in, as the scenario chosen has it, and when, as argued. */
function coming(theia: TheiaModel): EventPhase {
  const { words, source } = COMING[theia];
  return phase(
    'theia',
    -APPROACH,
    'Theia comes in',
    `${words} When is argued: 4,510 million years ago, from the Moon’s oldest zircons ([Barboni et al.](barboni2017)), or nearer 4,350 million, from many lunar rocks ([Borg & Carlson](borg2023)). The clock follows the date and the scenario chosen on the rail.`,
    [source, 'barboni2017', 'borg2023'],
  );
}
