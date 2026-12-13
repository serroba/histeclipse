/**
 * The magnetic barcode as a clock (#1490): the field's reversals of the last 4.3 million years
 * across, black where it was normal as today, white where reversed, and above them a section of
 * rock with a barcode of its own, to slide along until it fits. Where it fits, its top and base
 * take the barcode's ages. The section is cut from the time scale itself, so it fits exactly; a
 * real one is stretched where its layers piled up faster. The drawing in words follows the slider.
 */

import {
  BARCODE_END,
  matchShare,
  SECTION,
  SECTION_LENGTH,
  SLIDE_END,
  stretches,
} from '../sources/polarityMatch';
import { element } from './dom';
import type { CardModel } from './markerCard';
import './matchedSection.css';

const SVG = 'http://www.w3.org/2000/svg';
const WIDTH = 320;
const HEIGHT = 120;
const LEFT = 8;
const RIGHT = WIDTH - 8;
const SECTION_Y = 18;
const SCALE_Y = 62;
const BAR = 18;
/** The epochs of the time scale, named as Kono 2024 names them, Ma. */
const NAMES: readonly (readonly [string, number, number])[] = [
  ['Brunhes', 0, 0.773],
  ['Matuyama', 0.773, 2.595],
  ['Gauss', 2.595, 3.596],
  ['Gilbert', 3.596, 4.3],
];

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

const x = (ma: number) => LEFT + ((RIGHT - LEFT) * ma) / BARCODE_END;

const ma = (value: number) => `${value.toFixed(2)} million years`;

/** What the drawing shows with the section's top at `top` Ma, in words. */
export function sectionReading(top: number): string {
  const share = matchShare(top);
  if (share === 1)
    return `It fits: with its top at ${ma(top)}, every stretch of the section matches the time scale. So its top is ${ma(top)} old and its base ${ma(top + SECTION_LENGTH)}, and the short normal stretch in its lower part is the Olduvai.`;
  return `With its top at ${ma(top)}, ${String(Math.round(share * 100))}% of the section matches the time scale. Slide it until every stretch fits.`;
}

/** A barcode's stretches as rectangles, from `young` to `old` Ma, drawn from `at` across. */
function bars(young: number, old: number, at: number, y: number): SVGRectElement[] {
  return stretches(young, old).map((stretch) =>
    svg('rect', {
      x: x(at + stretch.young - young),
      y,
      width: Math.max(x(stretch.old) - x(stretch.young), 0.5),
      height: BAR,
      class: `section-stretch is-${stretch.polarity}`,
    }),
  );
}

function drawing(): { readonly root: SVGSVGElement; readonly slide: (top: number) => void } {
  const root = svg('svg', {
    viewBox: `0 0 ${String(WIDTH)} ${String(HEIGHT)}`,
    class: 'section-drawing',
    'aria-hidden': 'true',
  });
  root.append(
    svg('text', { x: LEFT, y: SECTION_Y - 5, class: 'section-label' }, 'A section of rock'),
    svg('text', { x: LEFT, y: SCALE_Y - 5, class: 'section-label' }, 'The time scale'),
    ...bars(0, BARCODE_END, 0, SCALE_Y),
    svg('rect', {
      x: LEFT,
      y: SCALE_Y,
      width: RIGHT - LEFT,
      height: BAR,
      class: 'section-frame',
    }),
  );
  for (const [name, young, old] of NAMES)
    root.append(
      svg(
        'text',
        { x: (x(young) + x(old)) / 2, y: SCALE_Y + BAR + 11, class: 'section-name' },
        name,
      ),
    );
  for (const tick of [0, 1, 2, 3, 4])
    root.append(
      svg(
        'text',
        { x: x(tick), y: HEIGHT - 3, class: `section-tick${tick === 0 ? ' is-start' : ''}` },
        tick === 0 ? 'today' : `${String(tick)}M`,
      ),
    );
  const section = svg('g', { class: 'section-rock' });
  section.append(
    ...bars(SECTION.top, SECTION.base, 0, SECTION_Y),
    svg('rect', {
      x: x(0),
      y: SECTION_Y,
      width: x(SECTION_LENGTH) - x(0),
      height: BAR,
      class: 'section-frame',
    }),
  );
  root.append(section);
  const slide = (top: number) => {
    section.setAttribute('transform', `translate(${(x(top) - x(0)).toFixed(1)} 0)`);
    section.classList.toggle('is-fit', matchShare(top) === 1);
  };
  slide(0);
  return { root, slide };
}

/** The barcode and the section in a card: the drawing, the slider and the drawing in words. */
export const MATCHED_SECTION: CardModel = {
  label:
    'A section of rock and the magnetic time scale: move the slider to slide the section along it.',
  caption:
    'Black: the field normal, as today; white: reversed ([GTS 2020](gts2020Polarity)). The section is an example cut from the time scale itself, so it fits exactly where it belongs; a real section is matched the same way, stretch by stretch, to flips dated by potassium–argon ([Kono 2024](kono2024)).',
  controls: true,
  mount(host) {
    const { root, slide } = drawing();
    const slider = element('input', {
      type: 'range',
      min: '0',
      max: SLIDE_END.toFixed(2),
      step: '0.01',
      value: '0',
      class: 'section-slider',
      'aria-label': 'Age of the section’s top, in million years',
    });
    const reading = element(
      'p',
      { class: 'section-reading', 'aria-live': 'polite', 'data-testid': 'section-reading' },
      sectionReading(0),
    );
    slider.addEventListener('input', () => {
      const top = Number(slider.value);
      slide(top);
      reading.textContent = sectionReading(top);
    });
    const controls = element(
      'label',
      { class: 'section-control' },
      element('span', {}, 'Slide'),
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
