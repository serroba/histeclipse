/**
 * A lens's card drawing (#1938): the galaxy or cluster in front, and round it the images of what
 * lies behind, laid out as that lens's are: four points in a cross, a ring, a horseshoe, an arc.
 * A drawing of the layout, said so under it, never passed off as a photo.
 */

import { element } from '../../ui/dom';
import type { LensShape } from './famousObjects';

const SVG = 'http://www.w3.org/2000/svg';
const LENS = '#ffd59a';
const IMAGE = '#c9a6ff';

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Readonly<Record<string, string | number>>,
): SVGElementTagNameMap[K] {
  const made = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, String(value));
  return made;
}

const dot = (cx: number, cy: number, r: number, fill: string) => svg('circle', { cx, cy, r, fill });

const stroke = { fill: 'none', stroke: IMAGE, 'stroke-width': 4, 'stroke-linecap': 'round' };

/** The images round the lens, for each shape. */
const IMAGES: Readonly<Record<LensShape, () => SVGElement[]>> = {
  cross: () => [
    dot(-27, -3, 4, IMAGE),
    dot(25, 4, 4, IMAGE),
    dot(3, -26, 3.5, IMAGE),
    dot(-4, 27, 3.5, IMAGE),
  ],
  ring: () => [svg('circle', { cx: 0, cy: 0, r: 28, ...stroke, 'stroke-width': 3 })],
  // Two arcs on one ring, facing each other.
  arcs: () => [
    svg('path', { d: 'M -22 -17 A 28 28 0 0 1 22 -17', ...stroke }),
    svg('path', { d: 'M 26 10 A 28 28 0 0 1 -10 26', ...stroke }),
  ],
  // About three-quarters of a ring, open at the bottom.
  horseshoe: () => [svg('path', { d: 'M -19 21 A 28 28 0 1 1 19 21', ...stroke })],
  arc: () => [svg('path', { d: 'M -46 -16 A 70 70 0 0 1 46 -16', ...stroke, 'stroke-width': 3 })],
};

/** The lens in front: one galaxy, or for an arc the crowd of a cluster's galaxies. */
function front(shape: LensShape): SVGElement[] {
  if (shape !== 'arc') return [svg('ellipse', { cx: 0, cy: 0, rx: 9, ry: 7, fill: LENS })];
  return [
    [0, 26, 6],
    [-16, 34, 4],
    [17, 32, 4.5],
    [-4, 44, 3.5],
    [10, 16, 3],
  ].map(([x = 0, y = 0, r = 0]) => dot(x, y, r, LENS));
}

export function lensDrawing(shape: LensShape, name: string): HTMLElement {
  const picture = svg('svg', {
    viewBox: '-60 -50 120 100',
    width: 120,
    height: 100,
    role: 'img',
    'aria-label': `A drawing: the lens in front, and round it the images of ${name}.`,
  });
  picture.append(svg('rect', { x: -60, y: -50, width: 120, height: 100, fill: '#05070d' }));
  picture.append(...front(shape), ...IMAGES[shape]());
  return element(
    'figure',
    { class: 'lens-drawing', 'data-shape': shape },
    picture,
    element(
      'figcaption',
      {},
      `A drawing of how the images lie, not a photo: the lens in front (yellow), the images of ${name} (violet).`,
    ),
  );
}
