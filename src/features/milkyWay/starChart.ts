/**
 * The Stars topic's key as a chart (#2341): each measured star a point, its colour across (hot
 * and blue on the left, as astronomers draw it) and the light it gives off up, in the colour it
 * has in space (`starLight.ts`). It is the Hertzsprung–Russell diagram of the site's own file.
 * Four buttons stand on it where four kinds of star are (`starGroups.ts`): a pick lights that
 * kind in space and frames it here, and its count and one sentence are said in words under it.
 *
 * The points are drawn once, when the file arrives. A pick moves a frame over them and changes
 * the words: nothing is drawn again.
 */

import { STAR_KINDS, type StarKind } from '../../state/slices/galaxy';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import type { ChartedStars, ChartStars } from './starFile';
import { absoluteOf, groupSaid, STAR_GROUPS, type StarGroup } from './starGroups';
import './starChart.css';

/** What a pick of a kind starts with, before the kind (`galaxy:lit-red-dwarfs`). */
export const LIT_PICK = 'lit-';

/** The chart's edges: B−V across, and absolute V magnitude down (more light is up). */
const BV = [-0.4, 2] as const;
const ABSOLUTE = [-7.5, 16.5] as const;
/** The canvas's own pixels: two for each CSS px of a 320 px chart, whatever the screen's. */
const WIDTH = 640;
const HEIGHT = 440;
/** Canvas px across and down of a star's point: across, the hundredth of a magnitude the
 * catalogue gives colours to, so that its columns of stars touch and are not seen as stripes. */
const ACROSS = Math.ceil((0.01 * WIDTH) / 2.4);
const DOWN = 2;
/** How much of its colour one point lays down over those under it. */
const INK = 0.6;

/** How far along an axis a value is, 0 to 1, held to the chart. */
const along = (value: number, [from, to]: readonly [number, number]): number =>
  Math.min(1, Math.max(0, (value - from) / (to - from)));

/** A group's box on the chart, in hundredths of its width and height from its top left. */
export function boxOf({ bv, light }: StarGroup): {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
} {
  const [left, right] = [along(bv[0], BV), along(bv[1], BV)];
  const [top, bottom] = [
    along(absoluteOf(light[1]), ABSOLUTE),
    along(absoluteOf(light[0]), ABSOLUTE),
  ];
  return {
    left: left * 100,
    top: top * 100,
    width: (right - left) * 100,
    height: (bottom - top) * 100,
  };
}

/** The part of a 2D canvas the points need. */
export type Pen = Pick<
  CanvasRenderingContext2D,
  'fillStyle' | 'globalCompositeOperation' | 'fillRect'
>;

/** Draw every star whose colour was measured, each over those before it: where thousands share
 * a place it stays their colour, and does not add up to white. */
export function plot(pen: Pen, { count, bv, absolute, deep }: ChartedStars): void {
  pen.globalCompositeOperation = 'source-over';
  const channel = (k: number): string => String(Math.round(255 * (deep[k] ?? 1)));
  for (let k = 0; k < count; k += 1) {
    const colour = bv[k] ?? Number.NaN;
    if (Number.isNaN(colour)) continue;
    pen.fillStyle = `rgb(${channel(k * 3)} ${channel(k * 3 + 1)} ${channel(k * 3 + 2)} / ${String(INK)})`;
    pen.fillRect(
      Math.round(along(colour, BV) * (WIDTH - ACROSS)),
      Math.round(along(absolute[k] ?? 0, ABSOLUTE) * (HEIGHT - DOWN)),
      ACROSS,
      DOWN,
    );
  }
}

/** What a pick of a kind (`lit-red-dwarfs`) does to the view: lights it, or puts out the one
 * lit; nothing, if it names none. */
export function litBy(
  id: string,
): <State extends { readonly lit: StarKind | null }>(state: State) => State {
  const kind = STAR_KINDS.find((each) => each === id.slice(LIT_PICK.length));
  return (state) =>
    kind === undefined ? state : { ...state, lit: state.lit === kind ? null : kind };
}

/** What the chart shows: the stars as far as their file has come, and the kind lit. */
export interface StarsCharted extends Pick<ChartStars, 'stars'>, Partial<Pick<ChartStars, 'want'>> {
  readonly lit: StarKind | null;
}

const WAITING = 'The measured stars are on their way.';
const FAILED =
  'The measured stars’ file did not load, so their chart is empty. Reload to try again.';

/** The words under the chart: the kind lit, or how many stars there are to pick from. */
export function chartSaid({ stars, lit }: StarsCharted): string {
  if (stars === null) return WAITING;
  if (stars === 'failed') return FAILED;
  const index = STAR_GROUPS.findIndex(({ id }) => id === lit);
  const [group, found] = [STAR_GROUPS[index], stars.found[index]];
  if (group === undefined || found === undefined)
    return `${stars.count.toLocaleString('en')} stars measured one by one. Pick a kind to light it among them.`;
  return groupSaid(group, found);
}

function kindButton({ id, label }: StarGroup): HTMLButtonElement {
  return element(
    'button',
    {
      type: 'button',
      'data-pick': `galaxy:${LIT_PICK}${id}`,
      'data-kind': id,
      'aria-pressed': 'false',
    },
    label,
  );
}

/** The chart; `show` with null hides it. */
export function starChart(): {
  readonly root: HTMLElement;
  readonly show: (charted: StarsCharted | null) => void;
} {
  const canvas = element('canvas', {
    width: String(WIDTH),
    height: String(HEIGHT),
    'aria-hidden': 'true',
  });
  const frame = element('span', { class: 'star-chart-frame', 'aria-hidden': 'true', hidden: '' });
  const buttons = STAR_GROUPS.map(kindButton);
  const said = element('p', { class: 'star-chart-said', 'aria-live': 'polite' });
  const root = element(
    'div',
    { class: 'star-chart', hidden: '' },
    element(
      'div',
      { class: 'star-chart-plot', role: 'group', 'aria-label': 'Kinds of star to light' },
      canvas,
      frame,
      element('span', { class: 'star-chart-sun', 'aria-hidden': 'true' }, 'Sun'),
      ...buttons,
    ),
    element(
      'p',
      { class: 'star-chart-axes' },
      'Each point is a star measured one by one, in its own colour. Across: hot and blue to cool and red. Up: more light given off.',
    ),
    said,
  );
  let drawn: ChartedStars | null = null;
  let last: StarKind | null | undefined;
  return {
    root,
    show(charted) {
      root.hidden = charted === null;
      if (charted === null) return;
      const { stars, lit } = charted;
      if (stars === null) charted.want?.();
      else if (stars !== 'failed' && stars !== drawn) {
        drawn = stars;
        const pen = canvas.getContext('2d');
        if (pen !== null) plot(pen, stars);
      }
      const group = STAR_GROUPS.find(({ id }) => id === lit);
      frame.hidden = group === undefined;
      if (group !== undefined) {
        const box = boxOf(group);
        for (const side of ['left', 'top', 'width', 'height'] as const)
          frame.style.setProperty(side, `${box[side].toFixed(2)}%`);
      }
      for (const button of buttons)
        button.setAttribute('aria-pressed', String(button.dataset['kind'] === lit));
      // Another kind than when it was last shown is a pick: its count is brought into view.
      const picked = last !== undefined && last !== lit;
      last = lit;
      const words = chartSaid(charted);
      if (said.dataset['said'] === words) return;
      said.dataset['said'] = words;
      said.replaceChildren(...citedText(words));
      if (picked) said.scrollIntoView({ block: 'nearest' });
    },
  };
}
