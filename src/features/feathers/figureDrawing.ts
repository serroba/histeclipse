/**
 * "How feathers evolved" (#1575), its tree through time as SVG: the branches' names nested with
 * the brackets that join them, the axis from 260 to 60 million years ago, where feathers began
 * both ways, the moment's cursor, and the finds' dots, buttons laid over the drawing at their
 * ages, each opening its card. Its text equivalent is the drawing's label.
 */

import { element } from '../../ui/dom';
import { FEATHER_FINDS } from './finds';
import {
  ONE_ORIGIN_LABEL,
  SEPARATE_ORIGINS_LABEL,
  TREE_ROWS,
  axisFraction,
  axisTicks,
  childrenOf,
  cursorMa,
  originBands,
  rowDepth,
  rowIndex,
  treeDots,
  type TreeDot,
  type TreeRowId,
} from './tree';

const SVG = 'http://www.w3.org/2000/svg';

export function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Readonly<Record<string, string>> = {},
  ...children: (Node | string)[]
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

/** The tree's drawing, in its own units: the SVG scales to the bar's width. */
const WIDTH = 380;
const PLOT_LEFT = 122;
const PLOT_RIGHT = WIDTH - 10;
const HEADER = 30;
const ROW = 20;
const AXIS = 22;
const HEIGHT = HEADER + TREE_ROWS.length * ROW + AXIS;
const INDENT = 10;
/** How far each lane out sits off its row's line, alternately above and below. */
const LANE_STEP = 6;

const xOf = (ma: number): number => PLOT_LEFT + axisFraction(ma) * (PLOT_RIGHT - PLOT_LEFT);
const yOf = (row: TreeRowId): number => HEADER + rowIndex(row) * ROW + ROW / 2;
const fixed = (value: number): string => value.toFixed(1);

/** The tree's outline: its branches' names, nested, and the brackets that join them. */
function outline(): SVGGElement {
  const group = svg('g', { class: 'feather-outline' });
  const labelX = (row: TreeRowId): number => 8 + rowDepth(row) * INDENT;
  for (const row of TREE_ROWS) {
    group.append(
      svg(
        'text',
        {
          x: String(labelX(row.id)),
          y: fixed(yOf(row.id)),
          class: childrenOf(row.id).length > 0 ? 'feather-branch is-clade' : 'feather-branch',
          'dominant-baseline': 'central',
        },
        row.label,
      ),
    );
  }
  // A bracket from each branch down to what it holds, and the root's joining its three.
  const roots = TREE_ROWS.filter((row) => row.parent === undefined).map((row) => row.id);
  const brackets: [number, number, readonly TreeRowId[]][] = [
    [3, Math.min(...roots.map(yOf)), roots],
    ...TREE_ROWS.filter((row) => childrenOf(row.id).length > 0).map(
      (row): [number, number, readonly TreeRowId[]] => [
        labelX(row.id) + 3,
        yOf(row.id) + 5,
        childrenOf(row.id),
      ],
    ),
  ];
  for (const [x, top, children] of brackets) {
    const path = [`M${fixed(x)} ${fixed(top)}V${fixed(Math.max(...children.map(yOf)))}`];
    for (const child of children) {
      path.push(`M${fixed(x)} ${fixed(yOf(child))}H${fixed(labelX(child) - 2)}`);
    }
    group.append(svg('path', { d: path.join(''), class: 'feather-bracket' }));
  }
  return group;
}

/** The axis: a faint line along each row, a tick every 20 million years, labelled. */
function axis(): SVGGElement {
  const group = svg('g', { class: 'feather-axis' });
  const bottom = HEADER + TREE_ROWS.length * ROW;
  for (const row of TREE_ROWS) {
    const y = fixed(yOf(row.id));
    group.append(
      svg('line', {
        x1: fixed(PLOT_LEFT),
        x2: fixed(PLOT_RIGHT),
        y1: y,
        y2: y,
        class: 'feather-row-line',
      }),
    );
  }
  for (const ma of axisTicks()) {
    const x = fixed(xOf(ma));
    group.append(
      svg('line', {
        x1: x,
        x2: x,
        y1: String(HEADER),
        y2: String(bottom + 3),
        class: 'feather-tick',
      }),
      svg('text', { x, y: String(bottom + 13), 'text-anchor': 'middle' }, String(ma)),
    );
  }
  group.append(
    svg('text', { x: fixed(PLOT_LEFT - 14), y: String(bottom + 13), 'text-anchor': 'end' }, 'Ma'),
  );
  return group;
}

/** Where feathers began, both ways, drawn alike: dashed for one origin, dotted for several. */
function origins(): SVGGElement {
  const group = svg('g', { class: 'feather-origins-drawn' });
  for (const band of originBands()) {
    const top = Math.min(...band.rows.map(yOf)) - ROW / 2 + 2;
    const bottom = Math.max(...band.rows.map(yOf)) + ROW / 2 - 2;
    group.append(
      svg('rect', {
        x: fixed(xOf(band.fromMa)),
        y: fixed(top),
        width: fixed(xOf(band.toMa) - xOf(band.fromMa)),
        height: fixed(bottom - top),
        rx: '2',
        class: `feather-origin is-${band.kind}`,
        'data-origin': band.kind,
        'data-rows': band.rows.join(' '),
      }),
    );
  }
  // Each reading named once, above the rows, over its first band.
  for (const [kind, ma, y, label] of [
    ['one', 250, 10, ONE_ORIGIN_LABEL],
    ['several', 212, 22, SEPARATE_ORIGINS_LABEL],
  ] as const) {
    const x = xOf(ma);
    group.append(
      svg('path', {
        d: `M${fixed(x)} ${String(y + 2)}V${String(HEADER + 2)}`,
        class: `feather-origin-leader is-${kind}`,
      }),
      svg('text', { x: fixed(x + 3), y: String(y), class: 'feather-origin-label' }, label),
    );
  }
  return group;
}

/** The tree's text equivalent: each branch's finds and when, and where feathers began. */
function treeText(dots: readonly TreeDot[]): string {
  const taxa = new Map(FEATHER_FINDS.map((find) => [find.id, find.taxon]));
  const rows = TREE_ROWS.flatMap((row) => {
    const on = dots.filter((dot) => dot.row === row.id);
    if (on.length === 0) return [];
    const finds = on.map((dot) => `${String(taxa.get(dot.id))}, ${String(dot.ma)}`);
    return [`${row.label}: ${finds.join('; ')}`];
  });
  return [
    'A simplified tree through time, 260 to 60 million years ago: pterosaurs, ornithischians and theropods; within theropods, megalosauroids and coelurosaurs; within coelurosaurs, compsognathids, therizinosaurs, alvarezsaurs, oviraptorosaurs and paravians; within paravians, dromaeosaurs, troodontids, other paravians and avialans.',
    ...(rows.length === 0
      ? []
      : [`Finds, with their ages in millions of years. ${rows.join('. ')}.`]),
    'Where feathers began, both ways: one origin at the root, about 250 to 245 million years ago, before the three split; or separate origins on each of the three, 212 to 190 million years ago.',
  ].join(' ');
}

export interface TreeDrawing {
  readonly root: HTMLElement;
  /** The finds' dots, at their ages; none while the ages load. */
  dots(ages: ReadonlyMap<string, number>): void;
  /** The moment's cursor, hidden past the axis. */
  cursor(ma: number): void;
}

/** The tree through time; `pick` opens a find's card. */
export function treeDrawing(pick: (id: string) => void): TreeDrawing {
  const cursor = svg('line', {
    class: 'feather-cursor',
    y1: String(HEADER - 2),
    y2: String(HEADER + TREE_ROWS.length * ROW + 2),
    'data-testid': 'feather-cursor',
  });
  const drawing = svg(
    'svg',
    {
      class: 'feather-tree-drawing',
      viewBox: `0 0 ${String(WIDTH)} ${String(HEIGHT)}`,
      role: 'img',
    },
    axis(),
    origins(),
    outline(),
    cursor,
  );
  const layer = element('div', {
    class: 'feather-tree-dots',
    role: 'group',
    'aria-label': 'The finds: open one’s card',
  });
  layer.addEventListener('click', (event) => {
    const dot = event.target instanceof Element ? event.target.closest('[data-find]') : null;
    const id = dot?.getAttribute('data-find');
    if (typeof id === 'string') pick(id);
  });
  return {
    root: element('div', { class: 'feather-tree-stage' }, drawing, layer),
    dots(ages) {
      const dots = treeDots(ages);
      drawing.setAttribute('aria-label', treeText(dots));
      const byId = new Map(dots.map((dot) => [dot.id, dot]));
      layer.replaceChildren(
        ...FEATHER_FINDS.flatMap((find) => {
          const dot = byId.get(find.id);
          if (dot === undefined) return [];
          const button = element('button', {
            type: 'button',
            class: `feather-dot is-stage-${find.stage}`,
            'data-find': dot.id,
            'aria-label': `${find.taxon}, ${String(dot.ma)} million years ago: details`,
            title: find.taxon,
          });
          // Lanes alternately above and below the row's line, further out in turn.
          const offset = (dot.lane % 2 === 1 ? -LANE_STEP : LANE_STEP) * Math.ceil(dot.lane / 2);
          button.style.left = `${fixed((xOf(dot.ma) / WIDTH) * 100)}%`;
          button.style.top = `${fixed(((yOf(dot.row) + offset) / HEIGHT) * 100)}%`;
          return [button];
        }),
      );
    },
    cursor(ma) {
      const at = cursorMa(ma);
      if (at === null) cursor.setAttribute('display', 'none');
      else cursor.removeAttribute('display');
      const x = fixed(xOf(ma));
      cursor.setAttribute('x1', x);
      cursor.setAttribute('x2', x);
    },
  };
}
