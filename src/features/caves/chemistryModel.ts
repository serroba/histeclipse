/**
 * A cave's uranium–thorium dates drawn in its card (#1656): each date's ²³⁰Th/²³⁸U against its
 * uncorrected age, over the ingrowth curves towards equilibrium, with no uranium-234 to spare and
 * with the cave's middle amount. An SVG made from `chemistryDrawing`'s numbers, as the card's
 * model.
 */

import type { CardModel } from '../../ui/markerCard';
import type { ChemistryDrawing } from './chemistry';

const SVG = 'http://www.w3.org/2000/svg';
const WIDTH = 300;
const HEIGHT = 210;
const LEFT = 40;
const RIGHT = WIDTH - 12;
const TOP = 12;
const BOTTOM = HEIGHT - 34;
/** The steps the age axis may take, years, and about how many marks it has. */
const STEPS = [100, 200, 500, 1_000, 2_000, 5_000, 10_000, 20_000, 50_000, 100_000, 200_000];
const MARKS = 5;
const LARGEST_STEP = 200_000;

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Readonly<Record<string, string | number>>,
  text?: string,
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  if (text !== undefined) element.textContent = text;
  return element;
}

/** Marks every so many years up to `years`, about MARKS of them. */
export function ageMarks(years: number): readonly number[] {
  const step = STEPS.find((each) => years / each <= MARKS) ?? LARGEST_STEP;
  const marks: number[] = [];
  for (let at = step; at <= years; at += step) marks.push(at);
  return marks;
}

const yearsText = (years: number) =>
  years >= 1_000 ? `${(years / 1_000).toLocaleString('en')}k` : String(years);
const ratioText = (value: number) => value.toLocaleString('en', { maximumFractionDigits: 2 });

/** The SVG of a drawing: age runs right, the ratio up. */
export function chemistrySvg(drawing: ChemistryDrawing): SVGSVGElement {
  const x = (years: number) => LEFT + ((RIGHT - LEFT) * years) / drawing.years;
  const y = (ratio: number) => BOTTOM - ((BOTTOM - TOP) * ratio) / drawing.ratio;
  const root = svg('svg', {
    viewBox: `0 0 ${String(WIDTH)} ${String(HEIGHT)}`,
    class: 'uth-drawing',
    'aria-hidden': 'true',
  });
  root.append(
    svg('line', { x1: LEFT, x2: RIGHT, y1: BOTTOM, y2: BOTTOM, class: 'uth-axis' }),
    svg('line', { x1: LEFT, x2: LEFT, y1: TOP, y2: BOTTOM, class: 'uth-axis' }),
    svg('line', { x1: LEFT, x2: RIGHT, y1: y(1), y2: y(1), class: 'uth-equilibrium' }),
    svg('text', { x: LEFT + 4, y: y(1) - 4, class: 'uth-label' }, 'equilibrium'),
    svg('text', { x: LEFT - 6, y: y(1) + 3, class: 'uth-tick-label is-end' }, '1'),
    svg('text', { x: LEFT - 6, y: BOTTOM + 3, class: 'uth-tick-label is-end' }, '0'),
    svg(
      'text',
      { x: (LEFT + RIGHT) / 2, y: HEIGHT - 4, class: 'uth-label is-middle' },
      'years ago (uncorrected)',
    ),
    svg('text', { x: LEFT + 4, y: TOP + 4, class: 'uth-label' }, '²³⁰Th/²³⁸U'),
  );
  for (const years of ageMarks(drawing.years))
    root.append(
      svg('line', { x1: x(years), x2: x(years), y1: BOTTOM, y2: BOTTOM + 4, class: 'uth-axis' }),
      svg(
        'text',
        { x: x(years), y: BOTTOM + 15, class: 'uth-tick-label is-middle' },
        yearsText(years),
      ),
    );
  drawing.curves.forEach(({ u234, points }, at) => {
    root.append(
      svg('polyline', {
        points: points.map((p) => `${x(p.years).toFixed(1)},${y(p.th230).toFixed(1)}`).join(' '),
        class: `uth-curve is-${at === 0 ? 'none-spare' : 'spare'}`,
      }),
    );
    // Labelled a third of the way along, above and left of the rising curve, clear of the dates.
    const along = points[Math.floor(points.length / 3)];
    if (along !== undefined && at > 0)
      root.append(
        svg(
          'text',
          { x: x(along.years) - 4, y: y(along.th230) - 6, class: 'uth-label is-end' },
          `²³⁴U/²³⁸U ${ratioText(u234)}`,
        ),
      );
  });
  for (const date of drawing.dates)
    root.append(svg('circle', { cx: x(date.years), cy: y(date.th230), r: 2.2, class: 'uth-date' }));
  return root;
}

/** The drawing in words, for those who cannot see it. */
export function chemistryLabel(drawing: ChemistryDrawing): string {
  const spare = drawing.curves[1];
  return `${String(drawing.dates.length)} dates’ thorium-230 to uranium-238, rising with age towards 1${
    spare === undefined
      ? ''
      : `, along the curve for ²³⁴U/²³⁸U ${ratioText(spare.u234)}, beside the dashed one for none to spare`
  }.`;
}

/** The card's model: the drawing, mounted while the card is open. */
export function chemistryModel(drawing: ChemistryDrawing): CardModel {
  return {
    label: chemistryLabel(drawing),
    caption:
      'Each dot is a date: its thorium-230 to uranium-238 against its age before the correction for dirt. The lines show that ratio growing in from none, with no uranium-234 to spare (dashed) and with this cave’s middle amount.',
    mount(host) {
      const drawn = chemistrySvg(drawing);
      host.append(drawn);
      return () => {
        drawn.remove();
      };
    },
  };
}
