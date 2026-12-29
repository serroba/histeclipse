import * as v from 'valibot';
import type { Graph, Vertex } from './graph';
import { MODES, type Mode } from './paths';
import type { Camera } from './layout';

export interface State {
  node: Vertex;
  mode: Mode;
  offset: number;
  path: Vertex[];
}

const count = v.pipe(v.number(), v.integer(), v.minValue(0));
const position = v.object({
  node: v.string(),
  mode: v.picklist(MODES),
  offset: count,
  path: v.pipe(v.array(v.string()), v.maxLength(64)),
  camera: v.object({
    yaw: v.pipe(v.number(), v.finite()),
    tilt: v.pipe(v.number(), v.minValue(-1.4), v.maxValue(1.4)),
    zoom: v.pipe(v.number(), v.minValue(0.6), v.maxValue(3)),
  }),
  expanded: v.boolean(),
  more: v.boolean(),
  other: v.boolean(),
  rows: v.pipe(count, v.maxValue(3000)),
  scroll: v.pipe(v.number(), v.finite()),
  focus: v.nullable(count),
});

type Reading = v.InferOutput<typeof position>;
const controls = (side: HTMLElement) =>
  Array.from(side.querySelectorAll<HTMLElement>('button, a, summary'));

/** One position only. The graph supplies its own names and text when it is opened again. */
export function bookmark(
  state: State,
  camera: Camera,
  side: HTMLElement,
  expanded: boolean,
): string {
  const index = controls(side).findIndex((el) => el === document.activeElement);
  return JSON.stringify({
    node: state.node.id,
    mode: state.mode,
    offset: state.offset,
    path: state.path.map((node) => node.id),
    camera,
    expanded,
    more: !!side.querySelector('.cx-more[open]'),
    other: !!side.querySelector('.cx-actions details[open]'),
    rows: Math.min(3000, side.querySelectorAll('.cx-list .cx-row').length),
    scroll: side.scrollTop,
    focus: index < 0 ? null : index,
  } satisfies Reading);
}

// Reject stale paths rather than drawing unsupported connections after a catalogue change.
function resolve(graph: Graph, place: Reading): State | undefined {
  const { mode, offset } = place;
  const node = graph.get(place.node);
  if (!node || (place.path.length && !place.path.includes(node.id))) return;
  const path: Vertex[] = [];
  for (const id of place.path) {
    const step = graph.get(id);
    const previous = path.at(-1);
    if (!step || path.includes(step)) return;
    if (
      previous &&
      !previous.links.some(
        (link) => link.to === step && link.relation !== 'reading' && link.relation !== 'similar',
      )
    )
      return;
    path.push(step);
  }
  return { node, mode, offset, path };
}

export function reopen(graph: Graph, raw: string): { state: State; place: Reading } | undefined {
  try {
    const place = v.parse(position, JSON.parse(raw));
    const state = resolve(graph, place);
    if (state) return { state, place };
  } catch {
    // Optional tab data can be malformed or from a different version.
  }
  return undefined;
}

export function restoreReading(side: HTMLElement, place: Reading): void {
  const more = side.querySelector<HTMLDetailsElement>('.cx-more');
  const other = side.querySelector<HTMLDetailsElement>('.cx-actions details');
  if (more) more.open = place.more;
  if (other) other.open = place.other;
  const focus = place.focus === null ? undefined : controls(side)[place.focus];
  const fallback = side.querySelector<HTMLElement>('.cx-more[open] summary, .cx-visit, a');
  (focus ?? fallback)?.focus({ preventScroll: true });
  side.scrollTop = place.scroll;
}
