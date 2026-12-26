/**
 * Our line of sight through Stephan's Quintet, from the side (#2038): true to scale along the
 * line, a dot for each published distance. The galaxies themselves would be far too small to see
 * at this scale, which is why it is drawn and not a view of the map.
 */

import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import {
  foregroundMly,
  groupFarMly,
  groupOnMapMly,
  ngc7319NearMly,
  stacked,
} from './quintetDistances';
import './sightLine.css';

const SVG = 'http://www.w3.org/2000/svg';

function svg(
  tag: string,
  attributes: Readonly<Record<string, string | number>>,
  text = '',
): SVGElement {
  const made = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, String(value));
  made.textContent = text;
  return made;
}

const WIDTH = 290;
/** Where each row of dots stands: NGC 7320's, and below it the other four's, on the axis. */
const FRONT = 64;
const LINE = 104;
const RADIUS = 2.1;
/** Where Earth is along the drawing, and how much of it a million light-years takes. */
const EARTH = 14;
const PER_MLY = 0.74;
const along = (mly: number) => EARTH + mly * PER_MLY;

function dots(values: readonly number[], kind: string, row: number): SVGElement[] {
  return stacked(values, (2 * RADIUS) / PER_MLY).map(({ at, level }) =>
    svg('circle', {
      class: kind,
      cx: along(at).toFixed(1),
      cy: (row - 5 - level * 2 * RADIUS).toFixed(1),
      r: RADIUS,
    }),
  );
}

const whole = (value: number) => String(Math.round(value));
const range = (values: readonly number[]) =>
  `${whole(Math.min(...values))} to ${whole(Math.max(...values))}`;

const count = { front: foregroundMly.length, far: groupFarMly.length, near: ngc7319NearMly.length };

function drawing(): SVGElement {
  const map = groupOnMapMly();
  const name = `Seen from the side, Earth at the left: ${whole(count.front)} estimates put NGC 7320 at ${range(foregroundMly)} million light-years, and ${whole(count.far)} put the other four at ${range(groupFarMly)} million. ${whole(count.near)} more put one of the four, NGC 7319, at ${range(ngc7319NearMly)} million, beside NGC 7320. This map has the group at ${whole(map)} million.`;
  const root = svg('svg', {
    viewBox: `0 0 ${whole(WIDTH)} ${whole(LINE + 30)}`,
    role: 'img',
    'aria-label': name,
  });
  root.append(
    svg('line', { class: 'axis row', x1: EARTH, y1: FRONT, x2: WIDTH - 4, y2: FRONT }),
    svg('line', { class: 'axis', x1: EARTH, y1: LINE, x2: WIDTH - 4, y2: LINE }),
    svg('circle', { class: 'earth', cx: EARTH, cy: LINE, r: 3.5 }),
    svg('text', { x: EARTH, y: LINE + 15 }, 'Earth'),
    ...[100, 200, 300].flatMap((at) => [
      svg('line', { class: 'axis', x1: along(at), y1: LINE, x2: along(at), y2: LINE + 4 }),
      svg('text', { x: along(at), y: LINE + 15 }, whole(at)),
    ]),
    svg('text', { x: along(150), y: LINE + 28 }, 'million light-years'),
    ...dots(foregroundMly, 'front', FRONT),
    ...dots(ngc7319NearMly, 'group', LINE),
    ...dots(groupFarMly, 'group', LINE),
    svg('circle', { class: 'map', cx: along(map).toFixed(1), cy: LINE - 5, r: RADIUS + 0.4 }),
    svg('text', { class: 'front beside', x: along(68), y: FRONT - 20 }, 'NGC 7320'),
    svg('text', { class: 'group beside', x: along(64), y: LINE - 4 }, 'NGC 7319, 1980s'),
    svg('text', { class: 'group', x: along(274), y: LINE - 20 }, 'The other four'),
  );
  return root;
}

const NOTE = `Each dot is a published distance that does not rely on redshift, from [NED’s lists](steer2017NedD). All ${whole(count.front)} for NGC 7320 put it ${range(foregroundMly)} million light-years away. Of ${whole(count.far + count.near)} for the other four, ${whole(count.far)} put them far behind it, at ${range(groupFarMly)} million. The rest, from the 1980s, put NGC 7319 beside it. They go by hydrogen gas taken to be NGC 7319’s own, but [Williams et al. (2002)](williams2002Quintet) find none in the galaxy, only in clouds around it. No distance here is sure enough to say which of the four is nearest. The ring is where this map has them, from their redshift. NASA and ESA give about 40 and 290 million ([ESA/Webb](esaWebbPictures)). At this scale a whole galaxy is far smaller than a dot.`;

/** The drawing, and a button, `label`, that goes to the other end of it. */
export function sightLine(label: string, go: () => void): HTMLElement {
  const button = element('button', { type: 'button' }, label);
  button.onclick = go;
  return element(
    'figure',
    { class: 'sight-line' },
    element('strong', {}, 'The line of sight, from the side'),
    drawing(),
    element('figcaption', {}, ...citedText(NOTE)),
    element('div', { class: 'sky-actions' }, button),
  );
}
