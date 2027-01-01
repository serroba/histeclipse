/**
 * The sheets a link can open (#381): the why, the impacts' paths, a fossil
 * group's lineages and the planetary boundaries' story. Each is left out of a link when closed.
 *
 * In a link:
 * - `interior` opens the present-day Earth cutaway, whole or down to a named shell.
 * - `why` is what the why panel explains, `all` for every source, or `here`.
 * - `craters` is `all`, or an Impact Earth Database id; `cratersin` is `map` (absent) or `box`.
 * - `lineages` is a fossil group, then perhaps `:` and a PBDB number (`dinosaurs:38613`),
 *   optionally followed by the map age and a site in the genus track (`@70~2`).
 * - `boundaries` is the boundaries' story's chapter.
 * - `list` is a layer's list (#850): `telescopes`, the great telescopes to find and go to.
 */

import { roundMa } from '../../deepTime/scale';
import { WIND_IDS, type WindId } from '../../data/galaxyWinds';
import { LINEAGE_GROUPS, type LineageGroup } from '../../data/lineages';
import { WHY_VIEWS, type WhyView } from '../../sources/registry';
import { choice, choiceOrNull, type Params } from '../slice';

/** The layers with a list of their own to find their things in (#850). */
export const LISTS = ['telescopes'] as const;
type List = (typeof LISTS)[number];

/** What the lineages through time show: a fossil group, and one of its names picked out. */
export interface LineagesView {
  readonly depth?: true;
  readonly globe?: true;
  readonly group: LineageGroup;
  readonly pick: number | null;
  readonly at?: number;
  readonly site?: number;
}

export const CRATERS_SHAPES = ['map', 'box'] as const;
export type CratersShape = (typeof CRATERS_SHAPES)[number];

/** What the impacts' paths show: all of them, or one crater's picked out. */
export type CratersView = 'all' | { readonly id: number };

/** The planetary boundaries' story's chapters (#434), in order; the Holocene's first (#453). */
export const BOUNDARY_CHAPTERS = ['holocene', 'safe', 'pressure', 'compare'] as const;
export type BoundaryChapter = (typeof BOUNDARY_CHAPTERS)[number];

export const INTERIOR_VIEWS = [
  'whole',
  'crust',
  'upper-mantle',
  'lower-mantle',
  'outer-core',
  'inner-core',
] as const;
export type InteriorView = (typeof INTERIOR_VIEWS)[number];

// Negative ticks precede the original Galaxy journey, preserving shared positions.
export const MAGNETAR_START = -180;
// Where to start pulling out, and how far from the magnetar to show the
// whole wave without leaving its orbit. Old shared links use the same fit.
export const FLARE_WIDE = -60;
export const FLARE_DISTANCE = 1.98e14;
// Start the flight to Earth before the local clock slows to seconds.
export const FLARE_APPROACH = 570;
export const FLARE_BEARING = { latitude: 10, longitude: -18 };
export function followingPulse(state: { galactic: string | null; flare?: number | null }): boolean {
  return state.galactic === 'flare' && (state.flare ?? MAGNETAR_START) >= FLARE_APPROACH;
}

export interface SheetsState {
  /** The outflow compared with the Milky Way, by the galaxy's name in Smethurst et al. */
  readonly outflow: WindId | null;
  /** Journey ticks. Zero starts the Galaxy crossing after the magnetar close-up. */
  readonly flare: number | null;
  readonly interior: InteriorView | null;
  /** The why panel open: what it explains, or every source; null when closed. */
  readonly why: WhyView | null;
  /**
   * The impacts' paths through time open (#304): all of them, or one crater's (its Impact Earth
   * Database id) picked out; null when closed.
   */
  readonly craters: CratersView | null;
  /** How the impacts' paths are drawn (#322): on a flat map, or in a 3D box with time as depth. */
  readonly cratersIn: CratersShape;
  /**
   * A fossil group's genera through time and place open (#358): the group, and the genus or
   * group within it picked out (its PBDB number); null when closed.
   */
  readonly lineages: LineagesView | null;
  /** The planetary boundaries' story open (#434), at a chapter; null when closed. */
  readonly boundaries: BoundaryChapter | null;
  /** A layer's list open (#850); null when closed. */
  readonly list: List | null;
}

export const SHEETS_DEFAULTS: SheetsState = {
  outflow: null,
  flare: null,
  interior: null,
  why: null,
  craters: null,
  cratersIn: 'map',
  lineages: null,
  boundaries: null,
  list: null,
};

export const SHEETS_PARAMS: Params<SheetsState> = {
  flare: {
    key: 'flare',
    parse(raw) {
      if (!/^-?\d{1,4}$/.test(raw) || Number(raw) < MAGNETAR_START || Number(raw) > 1000)
        throw new Error('Invalid flare position');
      return Number(raw);
    },
    format: (value) => (value === null ? null : String(value)),
  },
  outflow: choiceOrNull('outflow', WIND_IDS),
  interior: choiceOrNull('interior', INTERIOR_VIEWS),
  why: choiceOrNull('why', WHY_VIEWS),
  craters: {
    key: 'craters',
    parse: parseCraters,
    format: (craters) => (craters === null ? null : craters === 'all' ? 'all' : String(craters.id)),
  },
  cratersIn: choice('cratersin', CRATERS_SHAPES, SHEETS_DEFAULTS.cratersIn),
  lineages: {
    key: 'lineages',
    parse: parseLineagesView,
    format: (view) => {
      if (view === null) return null;
      const name =
        (view.globe ? 'globe:' : '') +
        (view.depth ? '3d:' : '') +
        (view.pick === null ? view.group : `${view.group}:${String(view.pick)}`);
      if (view.at === undefined) return name;
      const site = view.site === undefined ? '' : `~${String(view.site)}`;
      return `${name}@${String(roundMa(view.at))}${site}`;
    },
  },
  boundaries: choiceOrNull('boundaries', BOUNDARY_CHAPTERS),
  list: choiceOrNull('list', LISTS),
};

/** `craters=all`, or `craters=` and an Impact Earth Database id. */
function parseCraters(raw: string): CratersView {
  if (raw === 'all') return 'all';
  if (!/^\d{1,6}$/.test(raw)) throw new Error('expected all, or a crater’s id, such as 12');
  return { id: Number(raw) };
}

/** `lineages=` and a fossil group, then `:` and a PBDB number to pick one of its names out. */
function parseLineagesView(raw: string): LineagesView {
  const globe = raw.startsWith('globe:');
  if (globe) raw = raw.slice(6);
  const depth = raw.startsWith('3d:');
  const [name = '', moment, extra] = (depth ? raw.slice(3) : raw).split('@');
  const [group, pick, ...rest] = name.split(':');
  const known = LINEAGE_GROUPS.find((each) => each === group);
  if (known === undefined || rest.length > 0 || (pick !== undefined && !/^\d{1,7}$/.test(pick))) {
    throw new Error(
      `expected ${LINEAGE_GROUPS.join(', ')}, then perhaps : and a PBDB number, such as dinosaurs:38613`,
    );
  }
  const view = {
    ...(globe ? { globe: true as const } : {}),
    ...(depth ? { depth: true as const } : {}),
    group: known,
    pick: pick === undefined ? null : Number(pick),
  };
  if (extra !== undefined) throw new Error('expected a single map age');
  if (moment === undefined) return view;
  return timed(view, moment);
}

function timed(view: LineagesView, moment: string): LineagesView {
  const [age = '', site, tail] = moment.split('~');
  if (
    tail !== undefined ||
    !/^\d{1,3}(?:\.\d{1,3})?$/.test(age) ||
    Number(age) > 540 ||
    (site !== undefined && (view.pick === null || !/^\d{1,7}$/.test(site)))
  ) {
    throw new Error('expected a map age between 0 and 540 Ma and an optional site');
  }
  return { ...view, at: Number(age), ...(site === undefined ? {} : { site: Number(site) }) };
}
