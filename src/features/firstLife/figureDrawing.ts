/**
 * "Traces of first life" (#1765), its rows through time: Earth's dated events, the impacts in
 * three readings, LUCA by the clocks, the five kinds of evidence with their finds, and
 * cyanobacteria by a clock; the axis from 4,500 to 2,400 million years ago; the Great
 * Oxidation's band; the moment's cursor; the finds' dots, coloured by their kind of evidence,
 * each opening its card. Drawn as every story's tree is (`ui/storyTreeDrawing.ts`); what is the
 * story's own is the context it draws over the axis (`context.ts`), none of it a find.
 */

import {
  rowsInWords,
  svg,
  treeDrawing,
  type TreeDrawing,
  type TreeGeometry,
} from '../../ui/storyTreeDrawing';
import {
  ARCHEAN_ENDS_MA,
  CYANOBACTERIA_CLOCKS,
  EARTH_MARKS,
  GREAT_OXIDATION,
  HADEAN_ENDS_MA,
  IMPACT_READINGS,
  LUCA_CLOCKS,
  type ContextSpan,
} from './context';
import { LIFE_FINDS } from './finds';
import type { RowId } from './rows';
import { OLDEST_MA, TREE, YOUNGEST_MA } from './tree';
import { findClass } from './view';

const fixed = (value: number): string => value.toFixed(1);

/** A hover title for what is drawn. */
const titled = <E extends SVGElement>(node: E, label: string): E => {
  node.append(svg('title', {}, label));
  return node;
};

/** Where a span runs on the axis, clipped to it. */
function across(geometry: TreeGeometry<RowId>, span: ContextSpan): [number, number] {
  return [
    geometry.xOf(Math.min(span.fromMa, OLDEST_MA)),
    geometry.xOf(Math.max(span.toMa, YOUNGEST_MA)),
  ];
}

/** A clock's bar at `y`, with its best age ticked if it gives one. */
function clockBar(geometry: TreeGeometry<RowId>, span: ContextSpan, y: number): SVGGElement {
  const [left, right] = across(geometry, span);
  const group = svg('g', {
    class: span.faint === true ? 'first-life-clock is-faint' : 'first-life-clock',
    'data-span': span.id,
  });
  group.append(
    titled(
      svg('rect', {
        x: fixed(left),
        y: fixed(y - 1.5),
        width: fixed(Math.max(right - left, 1)),
        height: '3',
      }),
      span.label,
    ),
  );
  if (span.bestMa !== undefined) {
    const x = fixed(geometry.xOf(span.bestMa));
    group.append(
      svg('path', { d: `M${x} ${fixed(y - 4)}V${fixed(y + 4)}`, class: 'first-life-best' }),
    );
  }
  return group;
}

/** The impacts' three readings, one above another on their row. */
function impacts(geometry: TreeGeometry<RowId>): SVGGElement {
  const group = svg('g', { class: 'first-life-impacts' });
  const middle = geometry.yOf('impacts');
  IMPACT_READINGS.forEach((reading, index) => {
    const y = middle + (index - 1) * 5;
    const [left, right] = across(geometry, reading);
    const shape =
      reading.id === 'spike'
        ? svg('path', { d: `M${fixed(left)} ${fixed(y - 3)}V${fixed(y + 3)}` })
        : reading.id === 'decline'
          ? svg('path', {
              d: `M${fixed(left)} ${fixed(y - 2)}L${fixed(right)} ${fixed(y)}L${fixed(left)} ${fixed(y + 2)}Z`,
            })
          : svg('rect', {
              x: fixed(left),
              y: fixed(y - 1.5),
              width: fixed(right - left),
              height: '3',
            });
    shape.setAttribute('class', `first-life-impact is-${reading.id}`);
    shape.setAttribute('data-reading', reading.id);
    group.append(titled(shape, reading.label));
  });
  return group;
}

/** Earth's dated events on its row, and the eons' two boundaries across every row. */
function earth(geometry: TreeGeometry<RowId>): SVGGElement {
  const group = svg('g', { class: 'first-life-earth' });
  const y = geometry.yOf('earth');
  for (const mark of EARTH_MARKS) {
    const x = geometry.xOf(mark.ma);
    group.append(
      titled(
        svg('path', {
          d: `M${fixed(x)} ${fixed(y - 4)}L${fixed(x + 3)} ${fixed(y)}L${fixed(x)} ${fixed(y + 4)}L${fixed(x - 3)} ${fixed(y)}Z`,
          class: 'first-life-earth-mark',
          'data-mark': mark.id,
        }),
        `${mark.label}, ${String(mark.ma)} million years ago`,
      ),
    );
  }
  for (const ma of [HADEAN_ENDS_MA, ARCHEAN_ENDS_MA]) {
    const x = fixed(geometry.xOf(ma));
    group.append(
      svg('path', {
        d: `M${x} ${fixed(geometry.top)}V${fixed(geometry.bottom)}`,
        class: 'first-life-eon-line',
        'data-eon': String(ma),
      }),
    );
  }
  return group;
}

/** The Great Oxidation's band, from its earliest cited onset to the axis's end, and its label. */
function oxidation(geometry: TreeGeometry<RowId>): SVGGElement {
  const left = geometry.xOf(GREAT_OXIDATION.fromMa);
  const right = geometry.xOf(Math.max(GREAT_OXIDATION.toMa, YOUNGEST_MA));
  const group = svg('g', { class: 'first-life-oxidation', 'data-note': 'great-oxidation' });
  group.append(
    titled(
      svg('rect', {
        x: fixed(left),
        y: fixed(geometry.top),
        width: fixed(right - left),
        height: fixed(geometry.bottom - geometry.top),
        class: 'first-life-oxidation-band',
      }),
      'The Great Oxidation, from 2,501.5 to 2,220 million years ago',
    ),
  );
  const label = svg('text', {
    x: fixed(right),
    y: fixed(geometry.top - 3),
    class: 'first-life-oxidation-label',
  });
  label.textContent = 'Great Oxidation';
  group.append(label);
  return group;
}

/** All the context, behind the finds: the band first, then each row's own. */
function context(geometry: TreeGeometry<RowId>): SVGGElement {
  const luca = geometry.yOf('luca');
  const cyanobacteria = geometry.yOf('cyanobacteria');
  return svg(
    'g',
    { class: 'first-life-context' },
    oxidation(geometry),
    earth(geometry),
    impacts(geometry),
    ...LUCA_CLOCKS.map((span) =>
      clockBar(
        geometry,
        span,
        span.id === 'betts' ? luca + 4 : span.id === 'moody' ? luca - 4 : luca,
      ),
    ),
    ...CYANOBACTERIA_CLOCKS.map((span) => clockBar(geometry, span, cyanobacteria)),
  );
}

const NAMES: ReadonlyMap<string, string> = new Map(LIFE_FINDS.map((find) => [find.id, find.name]));

/** The rows through time; `pick` opens a find's card. */
export function lifeDrawing(pick: (id: string) => void): TreeDrawing {
  return treeDrawing({
    tree: TREE,
    finds: LIFE_FINDS.map((find) => ({
      id: find.id,
      name: find.name,
      dotClass: `first-life-dot ${findClass(find)}`,
    })),
    pick,
    cursorTestId: 'first-life-cursor',
    width: 640,
    plotLeft: 175,
    header: 14,
    rootBracket: false,
    overlay: context,
    text: (dots) =>
      [
        'The traces of first life through time, 4,500 to 2,400 million years ago, a row for each: Earth’s dated events; the impacts, in three readings, a hybrid bombardment from 4,200 to 3,500 million years ago, a spike at about 3,900 and a long decline; LUCA by two molecular clocks, the newer at about 4,200 million years ago, the earlier near 4,500; then the five kinds of evidence, carbon chemistry, mats and mounds, microfossils and their traces, biomarkers, and chemical signs of oxygen; and cyanobacteria by a clock, at about 3,387 and 2,900 million years ago. A band marks the Great Oxidation from 2,501.5 million years ago, past the axis’s end. A dashed outline marks a disputed find, a hollow one a withdrawn record.',
        rowsInWords(TREE, dots, NAMES),
      ]
        .filter((part) => part !== '')
        .join(' '),
  });
}
