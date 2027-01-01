/**
 * The telescopes' list (#850), for the corner of the view: the most significant telescopes,
 * filtered to space or the ground and to a band of light; a tap on one goes to it. DOM glue; what
 * it lists and where a tap goes are in `telescopeList.ts`.
 */

import { BAND_WORDS } from '../../data/telescopeCard';
import type { Telescope, Telescopes } from '../../data/telescopes';
import { element } from '../../ui/dom';
import { bandsIn, listed, rowText, type Band, type Kind, type ListFilter } from './telescopeList';

const KINDS: readonly (readonly [Kind, string])[] = [
  ['all', 'All'],
  ['space', 'In space'],
  ['ground', 'On Earth'],
];

export interface TelescopeListing {
  readonly parts: readonly HTMLElement[];
  /** The record to list, once it is here. */
  show(record: Telescopes): void;
}

/** Its first letter a capital, as a button's label. */
function capitalised(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** A row of buttons, one pressed. */
function choices<T>(
  label: string,
  options: readonly (readonly [T, string])[],
  pressed: T,
  pick: (value: T) => void,
): HTMLElement {
  return element(
    'div',
    { class: 'telescope-filter', role: 'group', 'aria-label': label },
    ...options.map(([value, text]) => {
      const made = element(
        'button',
        { type: 'button', class: 'telescope-choice', 'aria-pressed': String(value === pressed) },
        text,
      );
      made.addEventListener('click', () => {
        pick(value);
      });
      return made;
    }),
  );
}

/** A telescope's row: its name, and its size, light, years and place under it; a tap goes. */
function row(telescope: Telescope, onPick: (telescope: Telescope) => void): HTMLElement {
  const { title, meta } = rowText(telescope);
  const go = element(
    'button',
    { type: 'button', class: 'famous-item', 'data-telescope': telescope.id },
    element(
      'span',
      { class: 'famous-text' },
      element('span', { class: 'famous-title' }, title),
      element('span', { class: 'famous-meta' }, meta),
    ),
  );
  go.addEventListener('click', () => {
    onPick(telescope);
  });
  return element('li', {}, go);
}

export function createTelescopeListing(onPick: (telescope: Telescope) => void): TelescopeListing {
  const filters = element('div', { class: 'telescope-filters' });
  const list = element(
    'ul',
    { class: 'famous-list', 'data-testid': 'telescope-list' },
    element('li', { class: 'heart-credit' }, 'Loading the telescopes…'),
  );
  let record: Telescopes | null = null;
  let filter: ListFilter = { kind: 'all', band: null };

  function draw(): void {
    if (record === null) return;
    const bands: (readonly [Band | null, string])[] = [
      [null, 'All light'],
      ...bandsIn(record).map((band) => [band, capitalised(BAND_WORDS[band])] as const),
    ];
    filters.replaceChildren(
      choices('Where', KINDS, filter.kind, (kind) => {
        filter = { ...filter, kind };
        draw();
      }),
      choices('Light', bands, filter.band, (band) => {
        filter = { ...filter, band };
        draw();
      }),
    );
    const shown = listed(record, filter);
    list.replaceChildren(
      ...(shown.length === 0
        ? [element('li', { class: 'heart-credit' }, 'None of these telescopes sees that.')]
        : shown.map((telescope) => row(telescope, onPick))),
    );
  }

  return {
    parts: [
      element(
        'p',
        {},
        'The most significant, in space and on Earth: the largest of their kind in their time, firsts in their band of light, or known for landmark discoveries. Pick one to fly to it.',
      ),
      filters,
      list,
    ],
    show(shown) {
      if (shown === record) return;
      record = shown;
      draw();
    },
  };
}
