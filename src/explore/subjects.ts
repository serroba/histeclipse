/**
 * All subjects (#750): every layer the site draws, found in Explore under its topic, so nothing
 * falls back to knowing Layers. Built from the layer catalogue Layers itself uses, not a second
 * list: a layer added there is a subject here. Picking one turns it on and, where it draws
 * nothing at the moment shown, goes where its data is: an explicit navigation, as a destination
 * is, never a side effect of a layer toggle.
 */

import { LAYER_GROUPS, type LayerChoice } from '../state/layerCatalog';
import type { Layer, Span } from '../state/viewState';
import { LAST_GLACIAL_MAXIMUM_MA, LAYERS, withLayer } from '../state/viewState';
import { formatMa } from '../time/format';
import { isAhead } from '../time/present';
import { THEMES, TOPICS, type Topic } from './topics';

export interface Subject {
  readonly layer: Layer;
  readonly label: string;
  readonly about: string;
  readonly reach: string;
}

/** Each topic's subjects, in the catalogue's order. */
export function subjectsIn(topic: Topic): Subject[] {
  return LAYER_GROUPS.filter((group) => groupTopic(group.name) === topic).flatMap((group) =>
    group.layers.map(({ id, label, about, reach }) => ({ layer: id, label, about, reach })),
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
    params.set('layers', [...names].join(','));
  }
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

function prepareProjection(params: URLSearchParams): void {
  // Keep the reader's Earth orientation and place. Return from other bodies or a
  // distant view to a distance where the map can be read.
  const camera = params.get('cam')?.split(',');
  if (params.has('focus') || params.has('craft') || params.has('site')) params.delete('cam');
  else if (camera !== undefined && Number(camera[2]) > 6)
    params.set('cam', [...camera.slice(0, 2), '4.5'].join(','));
  // The panel's year is the bar's (#2182): from the past, or a day no link names, to the years
  // ahead, which a link that names no moment opens in.
  if (params.has('ma') || !isAhead(Number.parseInt(params.get('t') ?? '0', 10)))
    for (const key of ['t', 'cal', 'yw']) params.delete(key);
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
