/**
 * A sediment core drawn in its card (#1502): the core on a scale in centimetres, its caesium-137
 * markers at their depths, and, with an average lead-210 rate, the lead-210 left down it; and,
 * where a study's table gives them (#1657), the excess lead-210 and caesium-137 measured at each
 * depth, as dots. An SVG, made from `coreDrawing`'s numbers, as the card's model (a picture it
 * draws while open).
 */

import type { CoreProfile } from '../../data/coreProfiles';
import type { Core } from '../../data/cores';
import type { CardModel } from '../../ui/markerCard';
import { coreDrawing, labelPlaces, type CoreDrawing } from './coreDrawing';

const SVG = 'http://www.w3.org/2000/svg';
const WIDTH = 300;
const HEIGHT = 230;
const TOP = 18;
const BOTTOM = HEIGHT - 12;
const CORE_LEFT = 60;
const CORE_WIDTH = 34;
const LABEL_LEFT = CORE_LEFT + CORE_WIDTH + 8;
const CURVE_LEFT = 185;
const CURVE_WIDTH = 100;
/** The least room between two markers' labels, px. */
const LABEL_GAP = 13;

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

const cmText = (cm: number) => cm.toLocaleString('en', { maximumFractionDigits: 2 });

/** The curve panel's labels and the measured profile's marks (#1657): circles with errors, squares. */
function measuredMarks(drawing: CoreDrawing, y: (cm: number) => number): SVGElement[] {
  const marks: SVGElement[] = [];
  if (drawing.lead.length > 0 || drawing.measured.some((row) => row.lead !== null))
    marks.push(
      svg(
        'text',
        { x: CURVE_LEFT + CURVE_WIDTH, y: TOP - 5, class: 'core-lead-label' },
        'lead-210',
      ),
    );
  if (drawing.measured.some((row) => row.caesium !== null))
    marks.push(
      svg('text', { x: CURVE_LEFT, y: HEIGHT - 2, class: 'core-caesium-label' }, '■ caesium-137'),
    );
  const across = (share: number) => CURVE_LEFT + CURVE_WIDTH * share;
  for (const { cm, lead, leadError, caesium } of drawing.measured) {
    if (lead !== null && leadError !== null)
      marks.push(
        svg('line', {
          x1: across(Math.max(0, lead - leadError)),
          x2: across(Math.min(1, lead + leadError)),
          y1: y(cm),
          y2: y(cm),
          class: 'core-measured-error',
        }),
      );
    if (lead !== null)
      marks.push(
        svg('circle', { cx: across(lead), cy: y(cm), r: 2.4, class: 'core-measured-lead' }),
      );
    if (caesium !== null)
      marks.push(
        svg('rect', {
          x: across(caesium) - 2,
          y: y(cm) - 2,
          width: 4,
          height: 4,
          class: 'core-measured-caesium',
        }),
      );
  }
  return marks;
}

/** The SVG of a drawing: depth runs down, the top of the core at the top. */
export function coreSvg(drawing: CoreDrawing): SVGSVGElement {
  const span = BOTTOM - TOP;
  const y = (cm: number) => TOP + (span * cm) / drawing.depth;
  const root = svg('svg', {
    viewBox: `0 0 ${String(WIDTH)} ${String(HEIGHT)}`,
    class: 'core-drawing',
    'aria-hidden': 'true',
  });
  root.append(
    svg('rect', {
      x: CORE_LEFT,
      y: TOP,
      width: CORE_WIDTH,
      height: span,
      rx: 4,
      class: 'core-mud',
    }),
    svg('text', { x: CORE_LEFT + CORE_WIDTH / 2, y: TOP - 5, class: 'core-top' }, 'top'),
  );
  for (const cm of drawing.scale)
    root.append(
      svg('line', { x1: CORE_LEFT - 6, x2: CORE_LEFT, y1: y(cm), y2: y(cm), class: 'core-tick' }),
      svg('text', { x: CORE_LEFT - 9, y: y(cm) + 3, class: 'core-depth' }, `${cmText(cm)} cm`),
    );
  const places = labelPlaces(drawing.markers, drawing.depth, LABEL_GAP / span);
  drawing.markers.forEach(({ year, cm }, at) => {
    const label = TOP + span * (places[at] ?? 0);
    root.append(
      svg('line', {
        x1: CORE_LEFT - 2,
        x2: CORE_LEFT + CORE_WIDTH + 2,
        y1: y(cm),
        y2: y(cm),
        class: `core-marker is-${year}`,
      }),
      svg('text', { x: LABEL_LEFT, y: label + 3, class: `core-marker-label is-${year}` }, year),
    );
  });
  root.append(...measuredMarks(drawing, y));
  if (drawing.lead.length > 0) {
    const points = drawing.lead
      .map(({ cm, left }) => `${(CURVE_LEFT + CURVE_WIDTH * left).toFixed(1)},${y(cm).toFixed(1)}`)
      .join(' ');
    root.append(svg('polyline', { points, class: 'core-lead' }));
  }
  return root;
}

/** What the drawing shows, in words, for a screen reader: the model's label. */
export function drawingLabel(drawing: CoreDrawing): string {
  const markers = drawing.markers.map(({ year, cm }) => `the ${year} marker ${cmText(cm)} cm down`);
  const said = markers.length === 0 ? 'no caesium-137 marker given' : markers.join(', ');
  const measured =
    drawing.measured.length === 0
      ? ''
      : `; lead-210 and caesium-137 as measured at ${String(drawing.measured.length)} depths`;
  return `The core, ${cmText(drawing.depth)} cm drawn: ${said}${drawing.lead.length > 0 ? '; lead-210 falling with depth at its average rate' : ''}${measured}.`;
}

/** What the drawing's caption says: its markers, its curve, and its measurements. */
function caption(core: Core, drawing: CoreDrawing): string {
  const markers = 'Its caesium-137 markers at the depths its study gives.';
  const curve =
    drawing.lead.length > 0
      ? ` The lead-210 curve follows from its average rate, ${String(core.rate)} cm a year, halving every 22.3 years${drawing.measured.length > 0 ? '' : ': not the measured profile'}.`
      : '';
  const measured =
    drawing.measured.length > 0
      ? ' The dots are measured: excess lead-210 (circles, with their errors) and caesium-137 (squares), each as a share of its highest down the core.'
      : '';
  return `${markers}${curve}${measured}`;
}

/** The core's drawing as its card's model, or undefined with nothing to draw. */
export function coreModel(core: Core, profile?: CoreProfile): CardModel | undefined {
  const drawing = coreDrawing(core, profile);
  if (drawing === null) return undefined;
  return {
    label: drawingLabel(drawing),
    caption: caption(core, drawing),
    mount(host) {
      const drawn = coreSvg(drawing);
      host.append(drawn);
      return () => {
        drawn.remove();
      };
    },
  };
}
