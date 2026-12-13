/**
 * Uranium–lead's concordia, to move (#1489): the curve of crystals whose two clocks agree, ticked
 * in billions of years, and the Jack Hills zircon on it at 4,404 million years. A slider takes
 * lead from the crystal: its point leaves the curve, both clocks read younger, yet it slides along
 * a straight line that still points back to its true age, and the ratio of its two leads still
 * gives that age. The drawing in words follows the slider, for those who cannot see it.
 */

import type { MethodId } from '../sources/datingMethods';
import {
  afterLeadLoss,
  clockAges,
  concordia,
  leadLeadAge,
  type Ratios,
} from '../sources/concordia';
import { element } from './dom';
import type { CardModel, MarkerCardContent } from './markerCard';
import './concordia.css';

/** The Jack Hills zircon's age, years ([Wilde et al. 2001](wilde2001)). */
const JACK_HILLS = 4.404e9;

const SVG = 'http://www.w3.org/2000/svg';
const WIDTH = 320;
const HEIGHT = 230;
const LEFT = 30;
const RIGHT = WIDTH - 12;
const TOP = 12;
const BOTTOM = HEIGHT - 30;
/** The axes' reach: lead-207 per uranium-235, and lead-206 per uranium-238. */
const MAX_X = 90;
const MAX_Y = 1.05;
const OLDEST = 4.55e9;
const TICKS = [1e9, 2e9, 3e9, 4e9] as const;

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Readonly<Record<string, string | number>>,
  text?: string,
): SVGElementTagNameMap[K] {
  const made = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, String(value));
  if (text !== undefined) made.textContent = text;
  return made;
}

const px = ({ pb207u235 }: Ratios) => LEFT + ((RIGHT - LEFT) * pb207u235) / MAX_X;
const py = ({ pb206u238 }: Ratios) => BOTTOM - ((BOTTOM - TOP) * pb206u238) / MAX_Y;

const millions = (years: number) => `${Math.round(years / 1e6).toLocaleString('en-US')} million`;

/** What the drawing shows with `lost` (0 to 1) of the crystal's lead gone, in words. */
export function concordiaReading(lost: number): string {
  if (lost === 0)
    return `All its lead kept: both clocks read ${millions(JACK_HILLS)} years, and the crystal sits on the curve.`;
  const now = afterLeadLoss(JACK_HILLS, lost);
  const ages = clockAges(now);
  return `${String(Math.round(lost * 100))}% of its lead lost: the uranium-238 clock reads ${millions(ages.u238)} years, the uranium-235 clock ${millions(ages.u235)}. Off the curve, the crystal still sits on the straight line back to its true age, ${millions(JACK_HILLS)} years, and the ratio of its two leads still gives ${millions(leadLeadAge(now))}.`;
}

function drawing(): { readonly root: SVGSVGElement; readonly move: (lost: number) => void } {
  const root = svg('svg', {
    viewBox: `0 0 ${String(WIDTH)} ${String(HEIGHT)}`,
    class: 'concordia-drawing',
    'aria-hidden': 'true',
  });
  const curve = Array.from({ length: 121 }, (_, at) => concordia((OLDEST * at) / 120))
    .map((point, at) => `${at === 0 ? 'M' : 'L'}${px(point).toFixed(1)},${py(point).toFixed(1)}`)
    .join(' ');
  const truth = concordia(JACK_HILLS);
  root.append(
    svg('line', { x1: LEFT, x2: RIGHT, y1: BOTTOM, y2: BOTTOM, class: 'concordia-axis' }),
    svg('line', { x1: LEFT, x2: LEFT, y1: TOP, y2: BOTTOM, class: 'concordia-axis' }),
    svg(
      'text',
      { x: RIGHT, y: HEIGHT - 6, class: 'concordia-axis-label is-x' },
      'lead-207 ÷ uranium-235',
    ),
    svg(
      'text',
      {
        x: 0,
        y: 0,
        class: 'concordia-axis-label is-y',
        transform: `translate(12 ${String(TOP)}) rotate(90)`,
      },
      'lead-206 ÷ uranium-238',
    ),
    svg('line', {
      x1: px({ pb207u235: 0, pb206u238: 0 }),
      y1: py({ pb207u235: 0, pb206u238: 0 }),
      x2: px(truth),
      y2: py(truth),
      class: 'concordia-discordia',
    }),
    svg('path', { d: curve, class: 'concordia-curve' }),
  );
  for (const years of TICKS) {
    const point = concordia(years);
    root.append(
      svg('circle', { cx: px(point), cy: py(point), r: 2, class: 'concordia-tick' }),
      svg(
        'text',
        { x: px(point) + 5, y: py(point) + 10, class: 'concordia-tick-label' },
        `${String(years / 1e9)}B`,
      ),
    );
  }
  root.append(
    svg('circle', { cx: px(truth), cy: py(truth), r: 5, class: 'concordia-truth' }),
    svg(
      'text',
      { x: px(truth) - 6, y: py(truth) - 8, class: 'concordia-truth-label' },
      '4,404M: Jack Hills',
    ),
  );
  const crystal = svg('circle', { r: 4, class: 'concordia-crystal' });
  root.append(crystal);
  const move = (lost: number) => {
    const now = afterLeadLoss(JACK_HILLS, lost);
    crystal.setAttribute('cx', px(now).toFixed(1));
    crystal.setAttribute('cy', py(now).toFixed(1));
  };
  move(0);
  return { root, move };
}

/** The concordia in a card: the drawing, the slider and the drawing in words. */
const CONCORDIA: CardModel = {
  label: 'The concordia, with the Jack Hills zircon: move the slider to take lead from it.',
  caption:
    'Each point on the curve is a crystal whose two clocks agree, ticked in billions of years. Take lead from the Jack Hills zircon and it leaves the curve along the dashed line, which still points back to its true age ([Wetherill 1956](wetherill1956); [Vermeesch 2018](vermeesch2018)).',
  controls: true,
  mount(host) {
    const { root, move } = drawing();
    const slider = element('input', {
      type: 'range',
      min: '0',
      max: '90',
      step: '5',
      value: '0',
      class: 'concordia-slider',
      'aria-label': 'Lead lost, in percent',
    });
    const reading = element(
      'p',
      { class: 'concordia-reading', 'aria-live': 'polite', 'data-testid': 'concordia-reading' },
      concordiaReading(0),
    );
    slider.addEventListener('input', () => {
      const lost = Number(slider.value) / 100;
      move(lost);
      reading.textContent = concordiaReading(lost);
    });
    const controls = element(
      'label',
      { class: 'concordia-control' },
      element('span', {}, 'Lead lost'),
      slider,
    );
    host.append(root, controls, reading);
    return () => {
      root.remove();
      controls.remove();
      reading.remove();
    };
  },
};

/** A method's card with its drawing to move, where it has one: uranium–lead's concordia. */
export function withMethodModel(method: MethodId, card: MarkerCardContent): MarkerCardContent {
  return method === 'u-pb' ? { ...card, model: CONCORDIA } : card;
}
