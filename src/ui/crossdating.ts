/**
 * Crossdating, to try (#1491): a master chronology's rings, a bar a year as tall as the ring is
 * wide, and above it an older beam's rings, to slide along it until the patterns agree. Where they
 * do, every ring of the beam has its year, and its outer ring the year the tree was felled. Both
 * are made up for the drawing, and the caption says so. The drawing in words follows the slider.
 */

import {
  agreement,
  BEAM,
  BEAM_WIDTHS,
  MASTER,
  MASTER_WIDTHS,
  MATCH,
  SLIDE,
} from '../sources/crossdating';
import { element } from './dom';
import type { CardModel } from './markerCard';
import './crossdating.css';

const SVG = 'http://www.w3.org/2000/svg';
const WIDTH = 320;
const HEIGHT = 156;
const LEFT = 8;
const RIGHT = WIDTH - 8;
const BEAM_BASE = 60;
const MASTER_BASE = 130;
const TALL = 26;
const YEARS = MASTER.last - MASTER.first + 1;
const STEP = (RIGHT - LEFT) / YEARS;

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

const x = (year: number) => LEFT + (year - MASTER.first) * STEP;

/** What the drawing shows with the beam's outer ring at `outer`, in words. */
export function crossdatingReading(outer: number): string {
  const r = agreement(outer);
  const shown = r.toFixed(2).replace('-', '−');
  if (r >= MATCH)
    return `It matches: with its outer ring at ${String(outer)}, the beam’s wide and narrow rings fall on the master’s (agreement ${shown}). So its rings grew from ${String(outer - BEAM.rings + 1)} to ${String(outer)}, and with its bark edge, the tree was felled in ${String(outer)}.`;
  return `With its outer ring at ${String(outer)}, the beam’s rings and the master’s hardly agree (agreement ${shown}, where 1 is a perfect match). Slide it until they do.`;
}

/** Rings as bars, `widths` from `first` (a year), standing on `base`, scaled by `scale`. */
function rings(widths: readonly number[], first: number, base: number, scale: number) {
  return widths.map((width, at) => {
    const tall = Math.max(TALL * width * scale, 1);
    return svg('rect', {
      x: x(first + at) + 0.25,
      y: base - tall,
      width: Math.max(STEP - 0.5, 0.5),
      height: tall,
      class: 'crossdating-ring',
    });
  });
}

function drawing(): { readonly root: SVGSVGElement; readonly slide: (outer: number) => void } {
  const root = svg('svg', {
    viewBox: `0 0 ${String(WIDTH)} ${String(HEIGHT)}`,
    class: 'crossdating-drawing',
    'aria-hidden': 'true',
  });
  root.append(
    svg('text', { x: LEFT, y: 10, class: 'crossdating-label' }, 'An old beam'),
    svg(
      'text',
      { x: LEFT, y: MASTER_BASE - TALL * 1.5 - 4, class: 'crossdating-label' },
      'The master',
    ),
    ...rings(MASTER_WIDTHS, MASTER.first, MASTER_BASE, 1),
    svg('line', {
      x1: LEFT,
      x2: RIGHT,
      y1: MASTER_BASE,
      y2: MASTER_BASE,
      class: 'crossdating-axis',
    }),
  );
  for (const year of [1850, 1900, 1950, 2000])
    root.append(
      svg(
        'text',
        {
          x: x(year) + STEP / 2,
          y: HEIGHT - 4,
          class: `crossdating-year${year === MASTER.first ? ' is-start' : year === MASTER.last ? ' is-end' : ''}`,
        },
        String(year),
      ),
    );
  const beam = svg('g', { class: 'crossdating-beam' });
  // The beam's bars are drawn as if its inner ring grew in the master's first year, then slid.
  beam.append(
    ...rings(BEAM_WIDTHS, MASTER.first, BEAM_BASE, 1 / 0.7),
    svg('line', {
      x1: x(MASTER.first),
      x2: x(MASTER.first + BEAM.rings),
      y1: BEAM_BASE,
      y2: BEAM_BASE,
      class: 'crossdating-axis is-beam',
    }),
  );
  root.append(beam);
  const slide = (outer: number) => {
    const inner = outer - BEAM.rings + 1;
    beam.setAttribute('transform', `translate(${(x(inner) - x(MASTER.first)).toFixed(1)} 0)`);
    beam.classList.toggle('is-match', agreement(outer) >= MATCH);
  };
  slide(SLIDE.last);
  return { root, slide };
}

/** Crossdating in a card: the drawing, the slider and the drawing in words. */
export const CROSSDATING: CardModel = {
  label:
    'An old beam and a master tree-ring chronology: move the slider to slide the beam along it.',
  caption:
    'Each bar is a ring, as tall as the ring is wide. The master and the beam are made up for the drawing; a real beam is matched the same way, ring by ring, against a master built from overlapping trees ([Friedrich et al. 2004](friedrich2004)).',
  controls: true,
  mount(host) {
    const { root, slide } = drawing();
    const slider = element('input', {
      type: 'range',
      min: String(SLIDE.first),
      max: String(SLIDE.last),
      step: '1',
      value: String(SLIDE.last),
      class: 'crossdating-slider',
      'aria-label': 'Year of the beam’s outer ring',
    });
    const reading = element(
      'p',
      { class: 'crossdating-reading', 'aria-live': 'polite', 'data-testid': 'crossdating-reading' },
      crossdatingReading(SLIDE.last),
    );
    slider.addEventListener('input', () => {
      const outer = Number(slider.value);
      slide(outer);
      reading.textContent = crossdatingReading(outer);
    });
    const controls = element(
      'label',
      { class: 'crossdating-control' },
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
