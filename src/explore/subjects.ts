/**
 * All subjects (#750): every layer the site draws, found in Explore under its topic, so nothing
 * falls back to knowing Layers. Built from the layer catalogue Layers itself uses, not a second
 * list: a layer added there is a subject here, the stories Layers leaves to Life with them (#2246).
 * Picking one turns it on and, where it draws nothing at the moment shown, goes where its data is,
 * or out to the scale it belongs to (#2245): an explicit navigation, as a destination is, never a
 * side effect of a layer toggle.
 */

import { scaleAt } from '../astro/distanceScale';
import { BODY_RADIUS } from '../globe/bodyRadius';
import { LAYER_GROUPS, type LayerChoice } from '../state/layerCatalog';
import type { Layer, Span } from '../state/viewState';
import {
  BODIES,
  LAST_GLACIAL_MAXIMUM_MA,
  LAYERS,
  MILKY_WAY_DISTANCE,
  withLayer,
} from '../state/viewState';
import { formatMa } from '../time/format';
import { isAhead, LAST_YEAR, PRESENT_YEAR } from '../time/present';
import { backFromAhead, FIRST_AHEAD } from '../state/yearsAhead';
import { THEMES, TOPICS, type Topic } from './topics';

export interface Subject {
  readonly layer: Layer;
  readonly label: string;
  readonly about: string;
  readonly reach: string;
  /** Whether it is a story of life, which ends any other as it opens (#2246). */
  readonly story: boolean;
}

/** Each topic's subjects, in the catalogue's order. */
export function subjectsIn(topic: Topic): Subject[] {
  return LAYER_GROUPS.filter((group) => groupTopic(group.name) === topic).flatMap((group) =>
    group.layers.map(({ id, label, about, reach, story }) => ({
      layer: id,
      label,
      about,
      reach,
      story: story === true,
    })),
  );
}

/** The topic a catalogue group belongs to, if its name is a topic's. */
export function groupTopic(name: string): Topic | undefined {
  return TOPICS.find((topic) => THEMES[topic].short === name);
}

/** Where each deep span opens a subject without a moment of its own. */
const SPAN_MOMENTS: Readonly<Record<Exclude<Span, 'years'>, number>> = {
  ice: LAST_GLACIAL_MAXIMUM_MA,
  all: 66,
  eons: 2500,
};

const CHOICES: ReadonlyMap<Layer, LayerChoice> = new Map(
  LAYER_GROUPS.flatMap((group) => group.layers.map((choice) => [choice.id, choice] as const)),
);

/** The span a link shows: the years, or the deep scale it names. */
function spanOf(params: URLSearchParams): Span {
  if (params.get('ma') === null) return 'years';
  const scale = params.get('scale');
  return scale === 'ice' || scale === 'eons' ? scale : 'all';
}

/** The label and the link must agree when the current span cannot show a layer. */
function arrival(layer: Layer, span: Span) {
  const choice = CHOICES.get(layer);
  const to = choice?.spans[0];
  if (!choice || !to || choice.spans.includes(span)) return null;
  if (to === 'years') return 'years';
  return { scale: to, ma: choice.arrive?.ma ?? SPAN_MOMENTS[to] };
}

export function subjectTime(layer: Layer, span: Span): string {
  const target = arrival(layer, span);
  if (target === null) return 'Keep current time';
  if (target === 'years') return 'Return to calendar time';
  return 'Go to ' + formatMa(target.ma);
}

/**
 * The link picking `layer` gives: the reader's, with the layer on; where it draws nothing on the
 * span shown, at the first span it draws on (at its own moment there, if it has one).
 */
export function subjectQuery(layer: Layer, current: string): string {
  const params = new URLSearchParams(current);
  const names = new Set((params.get('layers') ?? '').split(','));
  if (layer === 'futures') {
    prepareProjection(params);
    const layers = new Set(LAYERS.filter((id) => names.has(id)));
    params.set('layers', [...withLayer(layers, layer, true)].join(','));
  } else {
    names.delete('');
    names.delete('futures');
    names.add(layer);
    // A record that ends before the year shown, as when following on from Climate futures.
    const last = CHOICES.get(layer)?.covers?.years?.[1];
    if (last !== undefined && last <= PRESENT_YEAR) backFromAhead(params);
    params.set('layers', [...names].join(','));
  }
  goWhere(params, CHOICES.get(layer));
  const target = arrival(layer, spanOf(params));
  if (target === 'years') {
    params.delete('ma');
    params.delete('scale');
  } else if (target) {
    params.set('ma', String(target.ma));
    params.set('scale', target.scale);
  }
  return params.toString().replaceAll('%2C', ',').replaceAll('%3A', ':');
}

/** The camera where a layer with a place of its own (#2245) is seen; any other leaves it be. */
function goWhere(params: URLSearchParams, choice: LayerChoice | undefined): void {
  if (choice?.zoom !== undefined) zoomOut(params);
  if (choice?.follows !== undefined) goOut(params, choice.follows);
  // Asked for by name, they are hidden no longer.
  if (choice?.id === 'orbits') params.delete('orbits');
  // Beside the globe, which the sky has not.
  if (choice?.header === true && params.get('mode') === 'sky') params.delete('mode');
  if (choice?.here === true || choice?.header === true) comeBack(params);
}

/** What a link says of another body, a craft, the sky or a close-up: gone on the way out. */
const ELSEWHERE = ['mode', 'projection', 'focus', 'view', 'craft', 'site', 'close', 'exo'];

/**
 * Out to the Milky Way stop, as the zoom rail goes: over the same place on Earth, only farther. A
 * view farther out keeps its distance, and one of an arm or of the Galaxy's centre stays as it is.
 */
function zoomOut(params: URLSearchParams): void {
  if (params.has('galactic') || params.has('centre')) return;
  // Round another body, the camera is not over a place on Earth.
  const cam = params.has('focus') ? null : params.get('cam');
  const [latitude = '0', longitude = '0', distance = '0'] = cam?.split(',') ?? [];
  for (const key of ELSEWHERE) params.delete(key);
  const out = Math.max(Number(distance), MILKY_WAY_DISTANCE);
  params.set('cam', [latitude, longitude, String(out)].join(','));
}

/** What a link says of a view that is not of a place on Earth, seen from above it. */
const OFF_EARTH = ['focus', 'view', 'craft', 'close', 'exo', 'galactic', 'centre'];

/**
 * Out from Earth to where the zoom draws a layer (#2245); a view that shows it in full already,
 * from any body, stays as it is.
 */
function goOut(
  params: URLSearchParams,
  { range, open }: NonNullable<LayerChoice['follows']>,
): void {
  const away = [...ELSEWHERE, ...OFF_EARTH].filter((key) => params.has(key));
  const orbiting = away.every((key) => key === 'focus' || (key === 'mode' && !inSky(params)));
  const cam = params.get('cam')?.split(',') ?? [];
  const distance = Number(cam[2] ?? 0) * radiusOf(params.get('focus'));
  if (orbiting && distance >= range[1] && distance <= range[2]) return;
  // Round another body, the camera is not over a place on Earth.
  const [latitude = '0', longitude = '0'] = params.has('focus') ? [] : cam;
  for (const key of away) params.delete(key);
  params.set('cam', [latitude, longitude, String(open)].join(','));
}

const inSky = (params: URLSearchParams): boolean => params.get('mode') === 'sky';

/** The radius of the body a link names, in Earth radii: Earth's own, if none. */
function radiusOf(focus: string | null): number {
  return BODY_RADIUS[BODIES.find((body) => body === focus) ?? 'earth'];
}

/** Near enough Earth to tell one country from another, in its radii. */
const OVER_A_PLACE = 3;

/**
 * Back over a place on Earth, from another body or too far out to tell a country: what About here
 * says is of a place. A view already over one stays as it is, the sky seen from one with it.
 */
function comeBack(params: URLSearchParams): void {
  if (params.get('mode') === 'sky') return;
  const cam = params.get('cam')?.split(',') ?? [];
  const far = cam.length > 0 && scaleAt(Number(cam[2]), 1) !== 'surface';
  if (!far && !OFF_EARTH.some((key) => params.has(key))) return;
  // Round another body, the camera is not over a place on Earth.
  if (params.has('focus')) params.delete('cam');
  else if (far) params.set('cam', [...cam.slice(0, 2), String(OVER_A_PLACE)].join(','));
  for (const key of OFF_EARTH) params.delete(key);
}

function prepareProjection(params: URLSearchParams): void {
  // Keep the reader's Earth orientation and place. Return from other bodies or a
  // distant view to a distance where the map can be read.
  const camera = params.get('cam')?.split(',');
  if (params.has('focus') || params.has('craft') || params.has('site')) params.delete('cam');
  else if (camera !== undefined && Number(camera[2]) > 6)
    params.set('cam', [...camera.slice(0, 2), '4.5'].join(','));
  // The panel's year is the bar's (#2182): from the past, on to the years ahead, the same day.
  const moment = params.get('t');
  if (params.has('ma')) params.delete('t');
  else if (moment !== null && !isAhead(Number.parseInt(moment, 10))) {
    params.set('t', moment.replace(/^[+-]?\d+/, String(FIRST_AHEAD)).replace('-02-29', '-02-28'));
    params.delete('cal');
    params.set('yw', '1750,' + String(LAST_YEAR));
  }
  for (const key of [
    'mode',
    'focus',
    'view',
    'craft',
    'site',
    'sel',
    'explore',
    'interior',
    'why',
    'wave',
    'centre',
    'constellation',
    'exo',
    'mission',
  ])
    params.delete(key);
}
