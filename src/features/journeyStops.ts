import { clockText, strikeMoment } from '../deepTime/strikeClock';
import { stops as dinosaurStops } from '../explore/dinosaurStops';
import { periodAt } from '../deepTime/periods';
import { CHICXULUB, DINOSAUR_MAP, TYRANNOSAURUS } from '../explore/destinations';
import { parseViewState, serializeViewState } from '../state/url';
import { changedStudy } from '../state/investigation';
import { describeStudy, studyStop } from './studyStops';
import type { ViewState } from '../state/viewState';

export interface Stop {
  title: string;
  query: string;
  find: string;
  /** A paused Chicxulub clock, seconds from impact. Never a request to start playback. */
  strike?: number;
}
const key = 'histeclipse.life.v1';
const allowed = new Set([
  'layers',
  'ma',
  'cam',
  'projection',
  'dw',
  'scale',
  'lineages',
  'compare',
  'life',
  'finds',
  'snowball',
  'explore',
]);
function lifeDestination(id: string | null): boolean {
  return id === DINOSAUR_MAP.id || id === TYRANNOSAURUS.id || id === CHICXULUB.id;
}
export const shareLimit = 6;

/** Keep only the Life view. Never include the observer, search text or unrelated URL fields. */
export function stopAt(state: ViewState, title: string, find = ''): Stop {
  const params = new URLSearchParams(serializeViewState(state));
  if (state.lineages || !lifeDestination(state.explore)) params.delete('explore');
  for (const name of [...params.keys()]) if (!allowed.has(name)) params.delete(name);
  if (state.lineages) {
    for (const name of ['ma', 'dw', 'compare', 'life', 'finds', 'scale']) params.delete(name);
    params.set('layers', '');
  }
  return { title: title.slice(0, 140), query: params.toString(), find };
}
export function describeStop(stop: Stop): string {
  const state = parseViewState(stop.query, new Date()).state;
  if (stop.strike !== undefined) return '66 Ma · ' + clockText(stop.strike);
  return state.investigation ? describeStudy(state.investigation) : describeLife(state, stop.find);
}

function describeLife({ lineages, ma, comparison, projection }: ViewState, find: string) {
  const at = lineages?.at ?? ma;
  const view = lineages
    ? (lineages.depth ? '3D tree' : '2D fan') + ' · ' + (lineages.globe ? 'Globe' : 'Map')
    : comparison
      ? 'Shared timeline'
      : find !== ''
        ? 'Specimen'
        : projection === 'map'
          ? 'Map'
          : 'Globe';
  if (at === null) return view;
  const age = at === 0 ? 'Today' : String(at) + ' Ma';
  const label = !lineages && projection === 'map' && view !== 'Map' ? view + ' · Map' : view;
  return [label, age, periodAt(at)?.name].filter(Boolean).join(' · ');
}

function validFind(find: unknown): boolean {
  return typeof find === 'string' && (find === '' || /^[a-zA-Z]+:[a-zA-Z0-9_-]{1,120}$/.test(find));
}
function allowedQuery(query: string): boolean {
  const params = new URLSearchParams(query);
  return (
    [...params.keys()].every((k) => allowed.has(k)) &&
    params.getAll('explore').every(lifeDestination)
  );
}

function valid(value: unknown): value is Stop {
  if (
    typeof value !== 'object' ||
    !value ||
    !('query' in value) ||
    !('title' in value) ||
    !('find' in value)
  )
    return false;
  const { query, title, find } = value;
  if (
    typeof query !== 'string' ||
    query.length > 1800 ||
    typeof title !== 'string' ||
    !title.trim() ||
    title.length > 140 ||
    !validFind(find)
  )
    return false;
  return validView(query, find, 'strike' in value ? value.strike : undefined);
}

function validView(query: string, find: unknown, strike: unknown) {
  const { warnings, state } = parseViewState(query, new Date());
  if (warnings.length) return false;
  if (
    strike !== undefined &&
    (!strikeMoment(strike) ||
      find !== '' ||
      state.investigation ||
      state.lineages ||
      !dinosaurStops(state).atImpact)
  )
    return false;
  // Require exactly the fields a study exports. No mixed or repeated parameters.
  if (state.investigation) {
    // Older observer stops have no explicit bearing and keep their horizon framing.
    const look = new URLSearchParams(query).has('look') ? state.look : undefined;
    return find === '' && query === studyStop(state.investigation, look).query;
  }
  return allowedQuery(query) && (state.lineages !== null || state.ma !== null);
}

export function readStops(text: string, limit: number): Stop[] {
  if (text.length > 60000) return [];
  try {
    const items: unknown = JSON.parse(text);
    if (!Array.isArray(items)) return [];
    return items
      .slice(0, limit)
      .filter(valid)
      .map(({ title, query, find, strike }: Stop) =>
        strike === undefined ? { title, query, find } : { title, query, find, strike },
      );
  } catch {
    return [];
  }
}

function identity(stop: Stop) {
  const query = new URLSearchParams(stop.query);
  query.delete('cam');
  query.delete('ma');
  const tree = query.get('lineages');
  if (tree !== null) query.set('lineages', tree.replace(/@[0-9.]+/, ''));
  return query.toString();
}
function sameStop(a: Stop, b: Stop): boolean {
  if (a.title !== b.title || a.find !== b.find) return false;
  if (!a.query.startsWith('investigation=')) return identity(a) === identity(b);
  return !changedStudy(
    parseViewState(a.query, new Date()).state.investigation,
    parseViewState(b.query, new Date()).state.investigation,
  );
}

export function journeyLog(storage: () => Storage): {
  list: () => readonly Stop[];
  record: (stop: Stop, explicit?: boolean) => void;
  clear: () => void;
} {
  let stops: Stop[] = [];
  // Only the current, unsaved visit can move when the clock or camera moves.
  let moving: Stop | undefined;
  try {
    stops = readStops(storage().getItem(key) ?? '[]', 24);
  } catch {
    /* A private tab can still use memory. */
  }
  function save() {
    try {
      if (stops.length) storage().setItem(key, JSON.stringify(stops));
      else storage().removeItem(key);
    } catch {
      /* Keep navigation usable without storage. */
    }
  }
  return {
    list: () => stops,
    clear() {
      stops = [];
      moving = undefined;
      save();
    },
    record(stop, explicit = false) {
      const last = stops.at(-1);
      if (last?.query === stop.query && last.find === stop.find && last.strike === stop.strike) {
        if (explicit) moving = undefined;
        return;
      }
      if (!explicit && moving && sameStop(moving, stop)) stops.pop();
      moving = explicit ? undefined : stop;
      stops = [...stops.slice(-23), stop];
      save();
    },
  };
}
