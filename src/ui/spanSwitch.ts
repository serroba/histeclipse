/**
 * How far the time bar reaches, as presets of range wherever time is shown (#730): the
 * industrial era (#1440), the Holocene's years, the ice ages, the 540 million years of the
 * elevation maps, or all of Earth's history. Going deeper is zooming out, not switching modes.
 *
 * In the time bar's scale row (#1116), with the bar's zoom and the period crumbs: the presets
 * set how much time the bar shows, so they sit with it. On a phone on its side a chip names the
 * preset shown and opens them; picking one, Escape or a tap elsewhere closes them.
 */

import type { Preset } from '../state/timeAxis';
import { SPAN_LABELS, type Span } from '../state/viewState';
import { element } from './dom';
import { spanIcon } from './icons';
import './spanSwitch.css';

export type { Preset, Span };

/** Each preset's word: the spans' own, and the industrial era's. */
const PRESET_LABELS: Readonly<Record<Preset, string>> = {
  industrial: 'Industrial era',
  ...SPAN_LABELS,
};

const PRESETS: readonly (readonly [Preset, string])[] = [
  [
    'industrial',
    'The industrial era, 1750 to today, and the paths on to 2100: measured warming, El Niño, the oceans, the ozone layer',
  ],
  ['years', 'The Holocene, the last 11,700 years, year by year: dates, states and eclipses'],
  ['ice', 'The last 2.6 million years: ice sheets, sea level, the first people'],
  ['all', 'The last 540 million years: moving continents, climate, life'],
  ['eons', 'All of Earth’s history'],
];

export interface SpanSwitch {
  /** The chip and the presets. */
  readonly root: HTMLElement;
  /** The presets themselves, a group of five buttons. */
  readonly group: HTMLElement;
  /**
   * The span the bar is in, `within`, and the preset it shows exactly, `picked`: a zoom into
   * part of a span (#1074) leaves no preset picked, the span marked as the one it is in.
   */
  render(within: Span, picked: Preset | null): void;
}

/**
 * A preset's word, its last word apart where it can go: on the narrowest phones "Industrial"
 * alone, so five presets fit a row with room (#1440).
 */
function words(span: Preset): (string | HTMLElement)[] {
  const label = PRESET_LABELS[span];
  if (span !== 'industrial') return [label];
  const cut = label.lastIndexOf(' ');
  return [label.slice(0, cut), element('span', { class: 'time-option-more' }, label.slice(cut))];
}

/** Switches made, for each group's own id. */
let made = 0;

export function createSpanSwitch(onSpan: (span: Preset) => void): SpanSwitch {
  const buttons = PRESETS.map(([span, title]) => {
    const button = element(
      'button',
      { type: 'button', class: 'time-option', 'aria-pressed': 'false', title },
      // The icon and the word, both kept on a phone: 540 Myr and 4.6 Gyr need their words (#1068).
      spanIcon(span),
      element('span', { class: 'icon-label icon-label-kept' }, ...words(span)),
    );
    button.addEventListener('click', () => {
      show(false);
      onSpan(span);
    });
    return [span, button] as const;
  });
  const group = element(
    'div',
    {
      class: 'time-switch',
      role: 'group',
      'aria-label': 'Time range presets',
      id: `time-switch-${String((made += 1))}`,
    },
    ...buttons.map(([, button]) => button),
  );
  const word = element('span', { class: 'time-scale-word' });
  const chip = element(
    'button',
    {
      type: 'button',
      class: 'time-scale-chip',
      'aria-expanded': 'false',
      'aria-controls': group.id,
    },
    word,
    element('span', { class: 'panel-fold-chevron', 'aria-hidden': 'true' }),
  );
  const root = element('div', { class: 'time-scale' }, chip, group);
  function show(open: boolean): void {
    root.toggleAttribute('data-open', open);
    // The bar's area, marked so it rises over the globe's panels while the presets are open.
    root.closest('.bottom')?.toggleAttribute('data-scale-open', open);
    chip.setAttribute('aria-expanded', String(open));
  }
  chip.addEventListener('click', () => {
    show(!root.hasAttribute('data-open'));
  });
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !root.hasAttribute('data-open')) return;
    show(false);
    chip.focus();
  });
  // A tap elsewhere closes them; a switch already closed (the other bar's) leaves all be, or it
  // would take the bar's raised mark from the one open.
  document.addEventListener('pointerdown', (event) => {
    if (!root.hasAttribute('data-open')) return;
    if (event.target instanceof Node && !root.contains(event.target)) show(false);
  });
  return {
    root,
    group,
    render(within, picked) {
      for (const [each, button] of buttons) {
        button.setAttribute('aria-pressed', String(each === picked));
        button.classList.toggle('is-within', picked === null && each === within);
      }
      const name = PRESET_LABELS[picked ?? within];
      word.textContent = name;
      chip.setAttribute(
        'aria-label',
        `Time range: ${name}${picked === null ? ', part of it' : ''}`,
      );
    },
  };
}
