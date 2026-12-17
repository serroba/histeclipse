/**
 * A deep-time story's tree through time as SVG (#1575, #1599, #1602): the branches' names nested
 * with the brackets that join them, dashed where a branch's place is argued; the time axis; what
 * the story draws over it (where feathers or flowers began, the span of a branch's finds); the
 * moment's cursor; and the finds' dots, buttons laid over the drawing at their ages, each opening
 * its card. Its text equivalent is the drawing's label. The layout is `storyTree.ts`; the
 * feathered animals', the flowering plants' and the trees' figures each draw theirs.
 */

import { element } from './dom';
import type { StoryTree, TreeDot } from './storyTree';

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

/** Where things are on the drawing, in its own units, for what a story draws over it. */
export interface TreeGeometry<Id extends string> {
  /** Where `ma` is across. */
  readonly xOf: (ma: number) => number;
  /** Where a row's line is down. */
  readonly yOf: (row: Id) => number;
  /** The rows' top, below the header. */
  readonly top: number;
  /** The rows' bottom, above the axis's labels. */
  readonly bottom: number;
  /** A row's height. */
  readonly row: number;
}

/** A find as its dot shows it. */
interface TreeFind {
  readonly id: string;
  /** Its name, as its card's title. */
  readonly name: string;
  /** Its dot's own classes beside `finds-dot`: its colour. */
  readonly dotClass: string;
}

export interface TreeDrawingOptions<Id extends string> {
  readonly tree: StoryTree<Id>;
  /** The finds, in the story's order. */
  readonly finds: readonly TreeFind[];
  /** Opens a find's card. */
  readonly pick: (id: string) => void;
  /** The cursor's test id: "feather-cursor". */
  readonly cursorTestId: string;
  /** The drawing's width, its own units: the SVG scales to the bar's width. */
  readonly width: number;
  /** Where the axis starts across: the branches' names are left of it. */
  readonly plotLeft: number;
  /** Room above the rows for what the story labels there. */
  readonly header: number;
  /** Whether a bracket joins the rows at the root, as the feathers' three. */
  readonly rootBracket: boolean;
  /** What the story draws over the axis, below the names. */
  readonly overlay?: (geometry: TreeGeometry<Id>) => SVGGElement;
  /** The tree in words, with its dots. */
  readonly text: (dots: readonly TreeDot<Id>[]) => string;
}

const ROW = 20;
const AXIS = 22;
const INDENT = 10;
/**
 * How far below a row's line an alternative tree's dashed tick joins it, so it is not drawn over
 * the solid tick of its parent; and how far left of its alternative parent's name its bracket runs.
 */
const ALT_DROP = 3;
const ALT_LEFT = 4;
/** How far each lane out sits off its row's line, alternately above and below. */
const LANE_STEP = 6;

const fixed = (value: number): string => value.toFixed(1);

export interface TreeDrawing {
  readonly root: HTMLElement;
  /** The finds' dots, at their ages; none while the ages load. */
  dots(ages: ReadonlyMap<string, number>): void;
  /** The moment's cursor, hidden past the axis. */
  cursor(ma: number): void;
}

/** The tree's outline: its branches' names, nested, and the brackets that join them. */
function outline<Id extends string>(
  options: TreeDrawingOptions<Id>,
  geometry: TreeGeometry<Id>,
): SVGGElement {
  const { tree } = options;
  const group = svg('g', { class: 'finds-outline' });
  const labelX = (row: Id): number => 8 + tree.rowDepth(row) * INDENT;
  for (const row of tree.rows) {
    const clade = tree.childrenOf(row.id).length > 0 || tree.altChildrenOf(row.id).length > 0;
    const classes = [
      'finds-branch',
      ...(clade ? ['is-clade'] : []),
      ...(row.alternative === true ? ['is-alternative'] : []),
    ];
    group.append(
      svg(
        'text',
        {
          x: String(labelX(row.id)),
          y: fixed(geometry.yOf(row.id)),
          class: classes.join(' '),
          'dominant-baseline': 'central',
        },
        row.label,
      ),
    );
  }
  // A bracket from each branch down to what it holds, and the root's joining its own if asked.
  const roots = tree.rows
    .filter((row) => row.parent === undefined && row.outside !== true)
    .map((row) => row.id);
  const brackets: [number, number, readonly Id[]][] = [
    ...(options.rootBracket
      ? [[3, Math.min(...roots.map(geometry.yOf)), roots] as [number, number, readonly Id[]]]
      : []),
    ...tree.rows
      .filter((row) => tree.childrenOf(row.id).length > 0)
      .map((row): [number, number, readonly Id[]] => [
        labelX(row.id) + 3,
        geometry.yOf(row.id) + 5,
        tree.childrenOf(row.id),
      ]),
  ];
  // A row whose place is argued is joined by a dashed tick of its own.
  const argued = new Set(tree.rows.filter((row) => row.argued === true).map((row) => row.id));
  for (const [x, top, children] of brackets) {
    const path = [`M${fixed(x)} ${fixed(top)}V${fixed(Math.max(...children.map(geometry.yOf)))}`];
    for (const child of children) {
      const tick = `M${fixed(x)} ${fixed(geometry.yOf(child))}H${fixed(labelX(child) - 2)}`;
      if (argued.has(child)) {
        group.append(
          svg('path', { d: tick, class: 'finds-bracket is-argued', 'data-argued': child }),
        );
      } else path.push(tick);
    }
    group.append(svg('path', { d: path.join(''), class: 'finds-bracket' }));
  }
  for (const row of tree.rows) group.append(...altBracket(tree, geometry, labelX, row.id));
  return group;
}

/**
 * An alternative tree's bracket (#1767), dashed: from just left of `parent`'s name to each row it
 * would hold instead, joining each a little below its line, past its solid tick; none if it holds
 * none.
 */
function altBracket<Id extends string>(
  tree: StoryTree<Id>,
  geometry: TreeGeometry<Id>,
  labelX: (row: Id) => number,
  parent: Id,
): SVGPathElement[] {
  const children = tree.altChildrenOf(parent);
  if (children.length === 0) return [];
  const x = labelX(parent) - ALT_LEFT;
  const ys = [geometry.yOf(parent), ...children.map((child) => geometry.yOf(child) + ALT_DROP)];
  const path = [
    `M${fixed(x)} ${fixed(Math.min(...ys))}V${fixed(Math.max(...ys))}`,
    `M${fixed(x)} ${fixed(geometry.yOf(parent))}H${fixed(labelX(parent) - 2)}`,
  ];
  for (const child of children) {
    const y = fixed(geometry.yOf(child) + ALT_DROP);
    path.push(`M${fixed(x)} ${y}H${fixed(Math.max(labelX(child) - 2, x))}`);
  }
  return [
    svg('path', {
      d: path.join(''),
      class: 'finds-bracket is-argued is-alternative',
      'data-alt-parent': parent,
    }),
  ];
}

/** The axis: a faint line along each row, a tick at each step, labelled. */
function axis<Id extends string>(
  options: TreeDrawingOptions<Id>,
  geometry: TreeGeometry<Id>,
): SVGGElement {
  const group = svg('g', { class: 'finds-axis' });
  const right = options.width - 10;
  for (const row of options.tree.rows) {
    const y = fixed(geometry.yOf(row.id));
    group.append(
      svg('line', {
        x1: fixed(options.plotLeft),
        x2: fixed(right),
        y1: y,
        y2: y,
        class: 'finds-row-line',
      }),
    );
  }
  for (const ma of options.tree.axisTicks()) {
    const x = fixed(geometry.xOf(ma));
    group.append(
      svg('line', {
        x1: x,
        x2: x,
        y1: String(geometry.top),
        y2: String(geometry.bottom + 3),
        class: 'finds-tick',
      }),
      svg('text', { x, y: String(geometry.bottom + 13), 'text-anchor': 'middle' }, String(ma)),
    );
  }
  group.append(
    svg(
      'text',
      {
        x: fixed(options.plotLeft - 14),
        y: String(geometry.bottom + 13),
        'text-anchor': 'end',
      },
      'Ma',
    ),
  );
  return group;
}

/** The tree through time, as `options` give it. */
export function treeDrawing<Id extends string>(options: TreeDrawingOptions<Id>): TreeDrawing {
  const { tree, width, plotLeft, header } = options;
  const right = width - 10;
  const height = header + tree.rows.length * ROW + AXIS;
  const geometry: TreeGeometry<Id> = {
    xOf: (ma) => plotLeft + tree.axisFraction(ma) * (right - plotLeft),
    yOf: (row) => header + tree.rowIndex(row) * ROW + ROW / 2,
    top: header,
    bottom: header + tree.rows.length * ROW,
    row: ROW,
  };
  const cursor = svg('line', {
    class: 'finds-cursor',
    y1: String(header - 2),
    y2: String(geometry.bottom + 2),
    'data-testid': options.cursorTestId,
  });
  const drawing = svg(
    'svg',
    {
      class: 'finds-tree-drawing',
      viewBox: `0 0 ${String(width)} ${String(height)}`,
      role: 'img',
    },
    axis(options, geometry),
    ...(options.overlay === undefined ? [] : [options.overlay(geometry)]),
    outline(options, geometry),
    cursor,
  );
  const layer = element('div', {
    class: 'finds-tree-dots',
    role: 'group',
    'aria-label': 'The finds: open one’s card',
  });
  layer.addEventListener('click', (event) => {
    const dot = event.target instanceof Element ? event.target.closest('[data-find]') : null;
    const id = dot?.getAttribute('data-find');
    if (typeof id === 'string') options.pick(id);
  });
  return {
    root: element('div', { class: 'finds-tree-stage' }, drawing, layer),
    dots(ages) {
      const dots = tree.treeDots(ages);
      drawing.setAttribute('aria-label', options.text(dots));
      const byId = new Map(dots.map((dot) => [dot.id, dot]));
      layer.replaceChildren(
        ...options.finds.flatMap((find) => {
          const dot = byId.get(find.id);
          if (dot === undefined) return [];
          const button = element('button', {
            type: 'button',
            class: `finds-dot ${find.dotClass}`,
            'data-find': dot.id,
            'aria-label': `${find.name}, ${String(dot.ma)} million years ago: details`,
            title: find.name,
          });
          // Lanes alternately above and below the row's line, further out in turn.
          const offset = (dot.lane % 2 === 1 ? -LANE_STEP : LANE_STEP) * Math.ceil(dot.lane / 2);
          button.style.left = `${fixed((geometry.xOf(dot.ma) / width) * 100)}%`;
          button.style.top = `${fixed(((geometry.yOf(dot.row) + offset) / height) * 100)}%`;
          return [button];
        }),
      );
    },
    cursor(ma) {
      if (tree.cursorMa(ma) === null) cursor.setAttribute('display', 'none');
      else cursor.removeAttribute('display');
      const x = fixed(geometry.xOf(ma));
      cursor.setAttribute('x1', x);
      cursor.setAttribute('x2', x);
    },
  };
}

/** Each row's finds in words, with their ages in millions of years, rows with none left out. */
export function rowsInWords<Id extends string>(
  tree: StoryTree<Id>,
  dots: readonly TreeDot<Id>[],
  names: ReadonlyMap<string, string>,
): string {
  const rows = tree.rows.flatMap((row) => {
    const on = dots.filter((dot) => dot.row === row.id);
    if (on.length === 0) return [];
    const finds = on.map((dot) => `${String(names.get(dot.id))}, ${String(dot.ma)}`);
    return [`${row.label}: ${finds.join('; ')}`];
  });
  return rows.length === 0
    ? ''
    : `Finds, with their ages in millions of years. ${rows.join('. ')}.`;
}
