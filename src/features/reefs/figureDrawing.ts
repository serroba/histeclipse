/**
 * "Who built the reefs" (#1770), its rows through time: the five builder groups with their finds,
 * on an axis from 540 million years ago to today; the five reef crises as bands across them all,
 * each labelled; the end-Ordovician and end-Cretaceous extinctions, which brought no reef crisis,
 * as faint dotted lines; the moment's cursor; the finds' dots, coloured by their builders, each
 * opening its card. Drawn as every story's tree is (`ui/storyTreeDrawing.ts`); what is the story's
 * own is the crises it draws over the axis (`crises.ts`).
 */

import {
  rowsInWords,
  svg,
  treeDrawing,
  type TreeDrawing,
  type TreeGeometry,
} from '../../ui/storyTreeDrawing';
import { CRISES, NO_CRISIS_MA, type Crisis } from './crises';
import { REEF_FINDS, type Builder } from './finds';
import { TREE } from './tree';
import { findClass } from './view';

const fixed = (value: number): string => value.toFixed(1);

/** The narrowest a band is drawn, so the shortest crises still show. */
const MIN_BAND = 2;

/** "372.2" for a band's edge, its decimals kept as the chart gives them. */
const ma = (value: number): string => String(Math.round(value * 100) / 100);

/** A crisis's band across every row, with its hover title and its short label above. */
function band(geometry: TreeGeometry<Builder>, crisis: Crisis, index: number): SVGGElement {
  const left = geometry.xOf(crisis.fromMa);
  const width = Math.max(geometry.xOf(crisis.toMa) - left, MIN_BAND);
  const group = svg('g', { class: 'reef-crisis', 'data-crisis': crisis.id });
  const rect = svg('rect', {
    x: fixed(left),
    y: fixed(geometry.top),
    width: fixed(width),
    height: fixed(geometry.bottom - geometry.top),
    class: 'reef-crisis-band',
  });
  rect.append(
    svg(
      'title',
      {},
      `${crisis.name} reef crisis, ${ma(crisis.fromMa)} to ${ma(crisis.toMa)} million years ago`,
    ),
  );
  // Labels alternate between two lines above the rows, so close crises' names don't collide.
  const label = svg('text', {
    x: fixed(left + width / 2),
    y: fixed(geometry.top - (index % 2 === 0 ? 3 : 12)),
    class: 'reef-crisis-label',
  });
  label.textContent = crisis.short;
  group.append(rect, label);
  return group;
}

/** An extinction that brought no reef crisis: a faint dotted line across every row. */
function noCrisis(geometry: TreeGeometry<Builder>, at: number, name: string): SVGPathElement {
  const x = fixed(geometry.xOf(at));
  const line = svg('path', {
    d: `M${x} ${fixed(geometry.top)}V${fixed(geometry.bottom)}`,
    class: 'reef-no-crisis',
  });
  line.append(svg('title', {}, `${name}: no reef crisis`));
  return line;
}

/** The crises, behind the finds. */
function crises(geometry: TreeGeometry<Builder>): SVGGElement {
  return svg(
    'g',
    { class: 'reef-crises' },
    ...NO_CRISIS_MA.map((each) => noCrisis(geometry, each.ma, each.name)),
    ...CRISES.map((crisis, index) => band(geometry, crisis, index)),
  );
}

const NAMES: ReadonlyMap<string, string> = new Map(REEF_FINDS.map((find) => [find.id, find.name]));

/** The rows through time; `pick` opens a find's card. */
export function reefDrawing(pick: (id: string) => void): TreeDrawing {
  return treeDrawing({
    tree: TREE,
    finds: REEF_FINDS.map((find) => ({
      id: find.id,
      name: find.name,
      dotClass: `reef-dot ${findClass(find)}`,
    })),
    pick,
    cursorTestId: 'reef-cursor',
    width: 640,
    plotLeft: 150,
    header: 24,
    rootBracket: false,
    overlay: crises,
    text: (dots) =>
      [
        `The reef builders through time, 540 million years ago to today, a row for each group: microbes, sponges, the Palaeozoic corals, the scleractinian corals, and rudists and others. Bands mark five reef crises: ${CRISES.map(
          (crisis) => `${crisis.name}, ${ma(crisis.fromMa)} to ${ma(crisis.toMa)}`,
        ).join(
          '; ',
        )} million years ago. Dotted lines mark the end-Ordovician and end-Cretaceous extinctions, which brought no reef crisis. A dashed outline marks a reef whose builders are argued.`,
        rowsInWords(TREE, dots, NAMES),
      ]
        .filter((part) => part !== '')
        .join(' '),
  });
}
