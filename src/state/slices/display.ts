/**
 * How things are shown (#381): the sky's figures and whose they are, the calendar the years are
 * counted in, and the light the Sun and the planets are shown in, close up.
 *
 * In a link:
 * - `figures` picks the constellation figures the sky view draws: `famous` (absent), `all`
 *   or `none`.
 * - `years` is the calendar the year bar counts in: `western` (absent), `hebrew`, `islamic`,
 *   `egyptian` or `roman`. It changes how years are listed, not the moment in `t`.
 * - `sun` is the channel of light the Sun is drawn in, close up: `visible` (absent),
 *   `magnetogram`, `304`, `171`, `193` or `131`.
 * - `light` is how a planet is shown close up: `look` (absent) or another light it has.
 * - `culture` is whose constellations the sky view draws: `modern` (absent) or a sky culture
 *   such as `babylonian_mulapin` or `chinese`.
 * - `mission` names a launch beyond Earth orbit by its first craft's GCAT id (`d00271`): with
 *   the spacecraft on, only its craft are drawn, with their whole route, and the bar plays
 *   that mission (#712). Absent means every launch.
 * - `craft` names the craft the camera is on (#796), by its GCAT id (`d01093`, `s20580`): the
 *   camera orbits it, close enough to see it, and `cam` is then in the craft's own size (half
 *   its longest side, its "radius"). `focus` stays the body it is about, which leaving it goes
 *   back to. Absent means a body is in focus. `site` (`url.ts`) names a telescope on the ground
 *   the camera is at instead (#864, #876), by its id in the record (`lovell`); links from before
 *   it say `craft=lovell`, and are still read so.
 * - `wave` opens a gravitational wave passing (#829): `gw150914`, the first one heard, two black
 *   holes, or `gw170817` (#990), two neutron stars; its ring of test masses and the space about it
 *   stretched and squeezed. Absent shows none.
 * - `chapter` is the part of the wave's story shown (#833): `source` (absent), `journey`,
 *   `space`, `detector` or `kilonova` (#992, GW170817's light). Only read with a wave; one its story does not have opens the source.
 * - `stand` is where Earthrise is seen from (#1465): `orbit` (absent), 110 km up as Apollo 8
 *   saw it, or a named place on the Moon's ground, such as `smythii` (Mare Smythii).
 * - `explore` names the destination the view was arrived at from (#726), such as
 *   `human-origins`; absent when the reader found their own way. A link with it and no view of
 *   its own (no `t`, `ma` or `cam`) opens that destination.
 * - `constellation` is a figure of the sky's culture shown in 3D, in space among its stars, by
 *   the end of its id: `Ori` (Orion, modern), or `001` with `culture=chinese`. Absent shows none.
 * - `cosmos` selects a landmark in Cosmic expansion, or on the freely orbiting globe a galaxy
 *   (`galaxy-m31`) or a famous object beyond it (`famous-ton-618`, #1938).
 *   `ageGyr` gives the age of the universe
 *   in billions of years, independent of Earth’s date and deep time: Cosmic expansion's, or
 *   out among the galaxies the universe's clock's (#1950), space drawn stretched as it was. `cosmicScale` selects
 *   physical distances at that age or comoving distances on today’s grid. `galaxies=observed` lights,
 *   on the universe's clock, only the galaxies whose light we see left them then: the past light
 *   cone (#1953). Absent draws them as they formed. `epoch` shows a modelled stage before the
 *   oldest light (#1954): `inflation`, `electroweak`, `hadrons`, `neutrinos`, `annihilation`,
 *   `nuclei` or `equality`. Absent shows the clock's age.
 * - `close` is a body beyond the Galaxy gone to, which the camera turns round (#2036):
 *   `famous:stephans-quintet`, a famous object, or `galaxy:m31`, a nearby galaxy. It selects the
 *   body too, as `cosmos` would, and the camera (`cam`) is then about it. Absent orbits Earth.
 * - `galactic` holds a spiral arm or stellar black hole in focus, for example `perseus`.
 * - `centre` is `sgra` to go in to Sagittarius A*, the black hole at the Galaxy's centre, with
 *   the stars seen going round it; `eht` the same with the Event Horizon Telescope's picture of it
 *   laid over it, as seen from Earth. Absent goes nowhere near it.
 * - `dated` names a dating method (#1485), such as `u-th`: the layers that can (the volcanoes,
 *   Humans, Caves, Impacts, Fossils, Ancient genomes) show only the records that method dated.
 *   Absent shows them all.
 * - `halo` is the curve Extraction's halo carries round the Earth (#2184), such as `population`.
 *   Absent is `co2`, the world's fossil CO₂.
 * - `fuel=dug` has Extraction's lights show the coal, oil and gas each country digs up (#2077).
 *   Absent is `burned`, the CO₂ of what it burns.
 * - `metal` is the one the Metals layer shows (#2075), such as `gold`. Absent is `copper`.
 *   `metalsAs=cubes` shows each metal as one cube at true size. Absent is on the globe.
 */

import { galacticName } from '../../astro/milkyWay';
import { webbTarget } from '../../data/webbGalaxies';
import { surveyVisit } from '../../data/observedFields';
import { EARLY_STAGE_IDS, type EarlyStageId } from '../../deepTime/beforeLight';
import { HALO_CURVES, type HaloCurveId } from '../../data/haloCurves';
import { METALS, type MetalId } from '../../data/metals';
import { SKY_CULTURES, type SkyCulture } from '../../data/skyCultures';
import { METHOD_IDS, type MethodId } from '../../sources/datingMethods';
import { SUN_LAYERS, type SunLayer } from '../../data/sunImages';
import { YEAR_CALENDARS, type YearCalendar } from '../../time/calendars';
import { choice, type Params } from '../slice';
import { CLIMATE_PARAM, DEFAULT_CLIMATE, type ClimateSelection } from './climate';

/** Which constellation figures the sky view draws: the best-known ones, all 88, or none. */
export const FIGURES = ['famous', 'all', 'none'] as const;
export type Figures = (typeof FIGURES)[number];

/** Whose fuel Extraction's lights show: each country's burned, or dug up there (#2077). */
export const FUEL_SIDES = ['burned', 'dug'] as const;
export type FuelSide = (typeof FUEL_SIDES)[number];

/** How the Metals layer shows its metals (#2075). */
export const METALS_AS = ['globe', 'cubes'] as const;
type MetalsAs = (typeof METALS_AS)[number];

/** How a planet is shown close up: as it looks, or another way where a mission gives one:
 * Venus's ground by radar, Mercury's minerals in enhanced colour, Jupiter recently. */
export const PLANET_LIGHTS = ['look', 'radar', 'minerals', 'recent', 'height', 'haze'] as const;
export type PlanetLight = (typeof PLANET_LIGHTS)[number];

/** The gravitational waves that can be shown passing (#829). */
const WAVES = ['gw150914', 'gw170817'] as const;
export type Wave = (typeof WAVES)[number];

/** The wave's story, in order (#833): its source, its journey, what it does to space, and how
 * Livingston heard it. */
export const WAVE_CHAPTERS = ['source', 'journey', 'space', 'detector', 'kilonova'] as const;
export type WaveChapter = (typeof WAVE_CHAPTERS)[number];

/** Where Earthrise is seen from (#1465): lunar orbit, or standing at a place on the Moon. */
export const MOON_STANDS = ['orbit', 'smythii'] as const;
export type MoonStand = (typeof MOON_STANDS)[number];

/** What the camera is on, close enough to see it (#796, #864, #876): a craft or a telescope's site. */
interface CameraOn {
  readonly kind: 'craft' | 'site';
  /** A craft's GCAT id, or a telescope's id in the record; lower case. */
  readonly id: string;
}

/** What kind of body beyond the Galaxy a close-up goes to: a famous object or a nearby galaxy. */
const CLOSE_KINDS = ['famous', 'galaxy'] as const;

/** A body beyond the Galaxy gone to, which the camera turns round (#2036). */
export interface CloseTarget {
  readonly kind: (typeof CLOSE_KINDS)[number];
  /** Its id among its kind's: `stephans-quintet`, `m31`. */
  readonly id: string;
}

/** The selection a close-up keeps, as its marker and card go by: `famous-ton-618`, `galaxy-m31`. */
export function closeKey(close: CloseTarget): string {
  return `${close.kind}-${close.id}`;
}

/** What can be gone in to at the Galaxy's centre: Sagittarius A*, the black hole; and the same
 * with the Event Horizon Telescope's picture over it. */
const CENTRES = ['sgra', 'eht'] as const;
type Centre = (typeof CENTRES)[number];

/** The end of a sky culture's figure id: `Ori`, `UMa`, `001`. */
const FIGURE_ID = /^[A-Za-z0-9_-]{1,16}$/;

/** A craft's GCAT id: `d…` beyond Earth, `s…` about it. */
const CRAFT_ID = /^[ds]\d{5}$/i;

/** A telescope's id in the record, as `site` gives it, or an error saying what was expected. */
export function parseSite(raw: string): string {
  if (!/^[a-z][a-z-]{1,39}$/i.test(raw)) {
    throw new Error('expected a craft’s GCAT id, such as d01093, or a telescope’s, such as lovell');
  }
  return raw.toLowerCase();
}

/** The craft the camera is on, by its GCAT id; null at a site or a body. */
export function craftOn(state: Pick<DisplayState, 'on'>): string | null {
  return state.on?.kind === 'craft' ? state.on.id : null;
}

/** The telescope on the ground the camera is at, by its id; null on a craft or a body. */
export function siteOn(state: Pick<DisplayState, 'on'>): string | null {
  return state.on?.kind === 'site' ? state.on.id : null;
}

export interface DisplayState {
  readonly climate: ClimateSelection;
  /** The same Earth camera on the globe or its equirectangular map. */
  readonly projection: 'globe' | 'map';
  readonly figures: Figures;
  /** The calendar the year bar counts in. */
  readonly years: YearCalendar;
  /** The channel of light the Sun is shown in, close up. */
  readonly sunLayer: SunLayer;
  /** How a planet is shown close up (#239): as it looks, or by another light where it has one. */
  readonly planetLight: PlanetLight;
  /** Whose constellations the sky view draws. */
  readonly culture: SkyCulture;
  /** The launch followed, by its first craft's GCAT id, lower case; null for every launch. */
  readonly mission: string | null;
  /** What the camera is on (#796, #864): a craft or a telescope's site; null for a body. */
  readonly on: CameraOn | null;
  /** The gravitational wave shown passing (#829); null when none. */
  readonly wave: Wave | null;
  /** The part of the wave's story shown (#833). */
  readonly waveChapter: WaveChapter;
  /** The destination the view was arrived at from, by its id; null when none. */
  readonly explore: string | null;
  /** Where Earthrise is seen from (#1465). */
  readonly stand: MoonStand;
  /** The dating method whose records alone are shown (#1485); null for all of them. */
  readonly dated: MethodId | null;
  /** The curve Extraction's halo carries round the Earth (#2184). */
  readonly halo: HaloCurveId;
  /** What Extraction's lights show of each country's fuel (#2077). */
  readonly fuel: FuelSide;
  /** The metal the Metals layer shows (#2075). */
  readonly metal: MetalId;
  /** How that layer shows them: on the globe, or each as one cube of all of it. */
  readonly metalsAs: MetalsAs;
  /** The culture's figure shown in 3D among its stars, by the end of its id; null for none. */
  readonly constellation: string | null;
  /** HIP number, optionally followed by the planet's catalogue name. */
  readonly exo: string | null;
  readonly cosmos: string | null;
  readonly ageGyr: number | null;
  readonly cosmicScale: 'physical' | 'comoving';
  /** Out on the universe's clock, today's galaxies as they formed, or as we observe them (#1953). */
  readonly galaxies: 'formed' | 'observed';
  /** A modelled stage before the oldest light, shown on the universe's clock (#1954); null for none. */
  readonly epoch: EarlyStageId | null;
  /** The black hole at the Galaxy's centre, gone in to with its stars; null for not. */
  readonly centre: Centre | null;
  /** A spiral arm or a stellar black hole in the Milky Way. */
  readonly galactic: string | null;
  /** A body beyond the Galaxy gone to, which the camera turns round; null orbits Earth. */
  readonly close: CloseTarget | null;
}

export const COSMOS_START = {
  cosmos: 'jades-gs-z14-0',
  ageGyr: null,
  cosmicScale: 'physical',
} as const;

// Survey links used to open over any view, even a map in deep time. The survey and
// neighbouring galaxies now share the present-day Earth's camera with the Milky Way.
export const GALAXY_VIEW = {
  mode: 'globe',
  projection: 'globe',
  view: 'free',
  focus: 'earth',
  on: null,
  galactic: null,
  centre: null,
  constellation: null,
  ma: null,
} as const;

export function isGalaxyView(cosmos: string | null): boolean {
  return (
    cosmos !== null &&
    (/^desi(?:-|$)|^galaxy-|^famous-/.test(cosmos) ||
      webbTarget(cosmos) !== undefined ||
      surveyVisit(cosmos) !== undefined)
  );
}

export const DISPLAY_DEFAULTS: DisplayState = {
  climate: DEFAULT_CLIMATE,
  projection: 'globe',
  figures: 'famous',
  years: 'western',
  sunLayer: 'visible',
  planetLight: 'look',
  culture: 'modern',
  mission: null,
  on: null,
  wave: null,
  waveChapter: 'source',
  explore: null,
  stand: 'orbit',
  dated: null,
  halo: 'co2',
  fuel: 'burned',
  metal: 'copper',
  metalsAs: 'globe',
  constellation: null,
  exo: null,
  cosmos: null,
  ageGyr: null,
  cosmicScale: 'physical',
  galaxies: 'formed',
  epoch: null,
  galactic: null,
  centre: null,
  close: null,
};

export const DISPLAY_PARAMS: Params<DisplayState> = {
  climate: CLIMATE_PARAM,
  projection: choice('projection', ['globe', 'map'], DISPLAY_DEFAULTS.projection),
  halo: choice('halo', HALO_CURVES, DISPLAY_DEFAULTS.halo),
  fuel: choice('fuel', FUEL_SIDES, DISPLAY_DEFAULTS.fuel),
  metal: choice('metal', METALS, DISPLAY_DEFAULTS.metal),
  metalsAs: choice('metalsAs', METALS_AS, DISPLAY_DEFAULTS.metalsAs),
  figures: choice('figures', FIGURES, DISPLAY_DEFAULTS.figures),
  years: choice('years', YEAR_CALENDARS, DISPLAY_DEFAULTS.years),
  sunLayer: choice('sun', SUN_LAYERS, DISPLAY_DEFAULTS.sunLayer),
  planetLight: choice('light', PLANET_LIGHTS, DISPLAY_DEFAULTS.planetLight),
  culture: choice('culture', SKY_CULTURES, DISPLAY_DEFAULTS.culture),
  mission: {
    key: 'mission',
    parse: (raw) => {
      // A craft beyond Earth orbit, or one that stayed about it (#800: s20580, Hubble).
      if (!CRAFT_ID.test(raw)) throw new Error('expected a craft’s GCAT id, such as d00271');
      return raw.toLowerCase();
    },
    format: (id) => id,
  },
  on: {
    key: 'craft',
    parse: (raw) => {
      if (CRAFT_ID.test(raw)) return { kind: 'craft', id: raw.toLowerCase() };
      // A telescope on the ground, as links from before `site` named it (#864).
      return { kind: 'site', id: parseSite(raw) };
    },
    // A site is written as `site` (`url.ts`).
    format: (on) => (on?.kind === 'craft' ? on.id : null),
  },
  wave: {
    key: 'wave',
    parse: (raw) => {
      const wave = WAVES.find((name) => name === raw.toLowerCase());
      if (wave === undefined) throw new Error('expected a gravitational wave, such as gw150914');
      return wave;
    },
    format: (wave) => wave,
  },
  waveChapter: choice('chapter', WAVE_CHAPTERS, DISPLAY_DEFAULTS.waveChapter),
  explore: {
    key: 'explore',
    parse: (raw) => {
      if (!/^[a-z][a-z0-9-]{0,47}$/.test(raw)) {
        throw new Error('expected a destination’s id, such as human-origins');
      }
      return raw;
    },
    format: (id) => id,
  },
  stand: choice('stand', MOON_STANDS, DISPLAY_DEFAULTS.stand),
  dated: {
    key: 'dated',
    parse: (raw) => {
      const method = METHOD_IDS.find((id) => id === raw);
      if (method === undefined) throw new Error('expected a dating method, such as u-th');
      return method;
    },
    format: (method) => method,
  },
  constellation: {
    key: 'constellation',
    parse: (raw) => {
      if (!FIGURE_ID.test(raw)) throw new Error('expected a figure’s id, such as Ori');
      return raw;
    },
    format: (id) => id,
  },
  exo: {
    key: 'exo',
    parse: (raw) => {
      if (!/^[1-9][0-9]{0,5}(?:~[^~]{1,80})?$/.test(raw))
        throw new Error('expected a Hipparcos number and optional planet name');
      return raw;
    },
    format: (value) => value,
  },
  cosmos: {
    key: 'cosmos',
    parse: (raw) => {
      if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(raw)) throw new Error('expected a cosmic landmark id');
      return raw;
    },
    format: (value) => value,
  },
  cosmicScale: choice('cosmicScale', ['physical', 'comoving'], DISPLAY_DEFAULTS.cosmicScale),
  galaxies: choice('galaxies', ['formed', 'observed'], DISPLAY_DEFAULTS.galaxies),
  epoch: {
    key: 'epoch',
    parse: (raw) => {
      const id = EARLY_STAGE_IDS.find((stage) => stage === raw);
      if (id === undefined) throw new Error('expected a stage before the oldest light');
      return id;
    },
    format: (id) => id,
  },
  ageGyr: {
    key: 'ageGyr',
    parse: (raw) => {
      const age = Number(raw);
      if (!/^\d+(?:\.\d+)?$/.test(raw) || age <= 0 || age > 13.8)
        throw new Error('expected a cosmic age up to 13.8 billion years');
      return age;
    },
    format: (age) => (age === null ? null : String(age)),
  },
  galactic: {
    key: 'galactic',
    parse: (raw) => {
      if (galacticName(raw) === undefined)
        throw new Error('expected a spiral arm or a stellar black hole');
      return raw;
    },
    format: (id) => id,
  },
  centre: {
    key: 'centre',
    parse: (raw) => {
      const centre = CENTRES.find((name) => name === raw.toLowerCase());
      if (centre === undefined)
        throw new Error('expected sgra, the black hole at the centre, or eht, with its picture');
      return centre;
    },
    format: (centre) => centre,
  },
  close: {
    key: 'close',
    parse: (raw) => {
      const [kind, id = ''] = raw.split(':');
      const known = CLOSE_KINDS.find((name) => name === kind);
      if (known === undefined || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(id))
        throw new Error('expected famous: or galaxy: and the id of a body beyond the Galaxy');
      return { kind: known, id };
    },
    format: (close) => (close === null ? null : `${close.kind}:${close.id}`),
  },
};
