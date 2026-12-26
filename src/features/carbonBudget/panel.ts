/**
 * Beside the globe while the carbon budget is on (#535): what the year shown emitted, in words; a
 * bar a year, emitted above the line and where it went below; each term's value that year; where
 * all emitted since 1850 went; and all of it as the level in a glass, past today as four (#2062).
 */

import type { LayerFactory } from '../../globe/layerHost';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { joinGlobePanels } from '../../ui/globePanels';
import { CHART_HEIGHT, CHART_WIDTH, type BudgetView } from './budgetModel';
import { glassPart } from './glass';
import type { GlassView } from './glassModel';
import type { CarbonMeasure } from '../../data/carbonMeasures';
import type { NationsView } from './nationsModel';
import './carbonBudget.css';

const SVG = 'http://www.w3.org/2000/svg';

function svg(tag: string, attributes: Readonly<Record<string, string>>): SVGElement {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function drawn({ bars, zeroY, cursorX }: BudgetView): SVGElement {
  const root = svg('svg', {
    viewBox: `0 0 ${String(CHART_WIDTH)} ${String(CHART_HEIGHT)}`,
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
    class: 'budget-chart',
  });
  const zero = String(zeroY);
  root.append(
    ...bars.map(({ id, d }) => svg('path', { d, class: `budget-bars is-${id}` })),
    svg('line', { x1: '0', x2: String(CHART_WIDTH), y1: zero, y2: zero, class: 'budget-zero' }),
  );
  if (cursorX !== null) {
    const at = String(cursorX);
    root.append(
      svg('line', { x1: at, x2: at, y1: '0', y2: String(CHART_HEIGHT), class: 'budget-cursor' }),
    );
  }
  return root;
}

function keyOf(view: BudgetView, side: 'from' | 'to', title: string): HTMLElement {
  return element(
    'div',
    { class: 'budget-side' },
    element('p', { class: 'budget-title' }, title),
    element(
      'ul',
      { class: 'budget-key' },
      ...view.key
        .filter((each) => each.side === side)
        .map(({ id, name, value }) =>
          element(
            'li',
            { class: `is-${id}` },
            element('span', { class: 'budget-swatch' }),
            element('span', {}, name),
            element('strong', {}, value),
          ),
        ),
    ),
  );
}

function sharesOf({ shares, sharesTitle }: BudgetView): HTMLElement[] {
  if (shares.length === 0) return [];
  // A part that rounds to nothing is left out; below zero, more was found than emitted.
  const words = shares.flatMap(({ name, share }) => {
    const percent = Math.round(share * 100);
    if (percent === 0) return [];
    return percent > 0
      ? `${name} ${String(percent)}%`
      : `${String(-percent)}% more found than emitted`;
  });
  const bar = element('div', { class: 'budget-split', 'aria-hidden': 'true' });
  for (const { id, share } of shares) {
    const part = element('span', { class: `is-${id}` });
    part.style.flexGrow = String(Math.max(0, share));
    bar.append(part);
  }
  return [
    element('p', { class: 'budget-title' }, sharesTitle),
    bar,
    element('p', { class: 'budget-shares' }, words.join(' · ')),
  ];
}

const MEASURES: readonly (readonly [CarbonMeasure, string])[] = [
  ['emitted', 'CO₂ this year'],
  ['warming', 'Warming caused'],
];

/** The switch between what the countries are coloured by. */
function measureSwitch(pick: (measure: CarbonMeasure) => void) {
  const buttons = MEASURES.map(([measure, name]) => {
    const button = element(
      'button',
      { type: 'button', 'data-measure': measure, 'aria-pressed': 'false' },
      name,
    );
    button.addEventListener('click', () => {
      pick(measure);
    });
    return { measure, button };
  });
  return {
    root: element(
      'div',
      { class: 'budget-switch', role: 'group', 'aria-label': 'Colour the countries by' },
      ...buttons.map(({ button }) => button),
    ),
    press(picked: CarbonMeasure): void {
      for (const { measure, button } of buttons)
        button.setAttribute('aria-pressed', String(measure === picked));
    },
  };
}

/** What the globe's colours mean, the countries with the most, and the one tapped. */
function nationsKey(view: NationsView, tapped: string | null): HTMLElement[] {
  const colours = element('ol', { class: 'budget-ramp' });
  for (const { colour, from } of view.key) {
    const step = element('li', {}, from);
    step.style.setProperty('--step', colour);
    colours.append(step);
  }
  const below = element('span', { class: 'budget-swatch' });
  below.style.setProperty('--term', view.below.colour);
  return [
    element('p', { class: 'budget-title' }, `${view.title}, ${view.unit}`),
    colours,
    element('p', { class: 'budget-below' }, below, ` ${view.below.words}`),
    ...(view.most === '' ? [] : [element('p', { class: 'budget-most' }, view.most)]),
    element(
      'p',
      { class: 'budget-tapped', 'aria-live': 'polite' },
      tapped ?? 'Tap a country for its numbers.',
    ),
  ];
}

export interface BudgetPanelView {
  readonly budget: BudgetView;
  /** All emitted since 1850, as a glass; null until it has loaded, and before 1850. */
  readonly glass: GlassView | null;
  readonly measure: CarbonMeasure;
  /** The countries' key, or what is said until their numbers have loaded. */
  readonly nations: NationsView | string;
  /** What the country at the place tapped says, if there is one. */
  readonly tapped: string | null;
}

/** The panel, given what its switch does; null takes it away. */
export const budgetPanel =
  (pick: (measure: CarbonMeasure) => void): LayerFactory<BudgetPanelView | null> =>
  (host) => {
    const text = element('p', { class: 'budget-said', 'aria-live': 'polite' });
    const glass = glassPart();
    const measures = measureSwitch(pick);
    const nations = element('div', { class: 'budget-nations' });
    const body = element('div', {});
    const root = element(
      'section',
      {
        class: 'budget-panel',
        'aria-label': 'Carbon budget',
        'data-testid': 'budget-panel',
        hidden: '',
      },
      text,
      glass.root,
      measures.root,
      nations,
      body,
      element(
        'p',
        { class: 'budget-credit' },
        ...citedText(
          'Chart: billion tonnes of CO₂ a year, Global Carbon Project. Countries: [Jones et al. 2023](jones2023). Paths after 2025: our statistics from the [AR6 Scenarios Database hosted by IIASA](ar6Scenarios), © IIASA 2022.',
        ),
      ),
    );
    joinGlobePanels(host.container, root, 2);
    return {
      update(shown) {
        root.hidden = shown === null;
        if (shown === null) return;
        const view = shown.budget;
        measures.press(shown.measure);
        nations.replaceChildren(
          ...(typeof shown.nations === 'string'
            ? [shown.nations]
            : nationsKey(shown.nations, shown.tapped)),
        );
        const ahead = shown.glass?.text ?? null;
        text.textContent = ahead ?? view.text;
        glass.show(shown.glass);
        body.replaceChildren(
          // Past the budget's years its chart stays at its last, and says so.
          ...(ahead === null ? [] : [element('p', { class: 'budget-last' }, view.text)]),
          drawn(view),
          element(
            'p',
            { class: 'budget-years', 'aria-hidden': 'true' },
            element('span', {}, String(view.first)),
            element('span', {}, String(view.last)),
          ),
          element(
            'div',
            { class: 'budget-sides' },
            keyOf(view, 'from', 'Above: emitted by'),
            keyOf(view, 'to', 'Below: where it went'),
          ),
          ...sharesOf(view),
        );
      },
    };
  };
