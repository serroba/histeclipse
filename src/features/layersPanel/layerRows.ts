/**
 * The Layers panel kept short to scan (#950): each row's one plain line, its full account and
 * sources folded under "More"; and a box at the top that narrows the rows to those that match.
 */

import { BOUNDARY_NAMES, type BoundaryId } from '../../data/planetaryBoundaries';
import { citedText } from '../../ui/citedText';
import { AHEAD, CURVES, LAYER_GROUPS, STORIES } from '../../state/layerCatalog';
import { openCurves } from '../../ui/curvesMenu';
import { BORDER_SOURCES, type BorderSource, type ViewState } from '../../state/viewState';
import { FIRST_AHEAD, futuresOpened } from '../../state/yearsAhead';
import { element } from '../../ui/dom';
import { uiIcon } from '../../ui/icons';

/** A row's words: the plain line, then the full account, folded. */
export function layerAbout(layer: { readonly summary: string; readonly about: string }): Node[] {
  return [
    element('p', { class: 'layer-about' }, layer.summary),
    element(
      'details',
      { class: 'layer-more' },
      element('summary', {}, 'More'),
      element('p', {}, ...citedText(layer.about)),
    ),
  ];
}

/**
 * For a layer that draws a planetary boundary's pressure or effects (#434), a line naming the
 * boundary, and a button that turns the boundaries' layer on: the wheel and the layers it links
 * are one set. A toggle, like any in the panel: it never moves time.
 */
export function boundaryLink(boundary: BoundaryId | undefined, turnOn: () => void): HTMLElement[] {
  if (boundary === undefined) return [];
  const button = element(
    'button',
    { type: 'button', class: 'layer-boundary-show', 'data-boundary': boundary },
    'Show the boundaries',
  );
  button.addEventListener('click', turnOn);
  return [
    element(
      'p',
      { class: 'layer-boundary' },
      `Planetary boundary: ${BOUNDARY_NAMES[boundary]}. `,
      button,
    ),
  ];
}

const SOURCE_LABELS: Readonly<Record<BorderSource, string>> = {
  cliopatria: 'Cliopatria',
  ohm: 'OpenHistoricalMap',
  both: 'Both: compare',
};

/** Whose borders the states are drawn with, chosen in their row. */
export function bordersSelect(onSource: (source: BorderSource) => void): HTMLSelectElement {
  const source = element(
    'select',
    { class: 'borders-select', 'aria-label': 'Borders from' },
    ...BORDER_SOURCES.map((option) => element('option', { value: option }, SOURCE_LABELS[option])),
  );
  source.addEventListener('change', () => {
    const picked = BORDER_SOURCES.find((option) => option === source.value);
    if (picked !== undefined) onSource(picked);
  });
  return source;
}

/**
 * The way to the stories of life (#2246), in the panel's Life group: they are told in Life, not
 * laid over the globe from here. The box that narrows the panel finds it by any story's name. The
 * panel is shut first: on a phone its sheet would cover the story picked.
 */
export function storiesDoor(shut: () => void, open: (() => void) | undefined): HTMLElement[] {
  if (open === undefined) return [];
  const button = element(
    'button',
    {
      type: 'button',
      class: 'layer-stories',
      'data-words': STORIES.map(({ label, summary }) => `${label} ${summary}`).join(' '),
    },
    uiIcon('explore', 18),
    element(
      'span',
      {},
      'Stories of life',
      element('small', {}, 'Feathers, flowers, dinosaurs, horses and more, told in Life'),
    ),
    element('span', { 'aria-hidden': 'true' }, '→'),
  );
  button.addEventListener('click', () => {
    shut();
    open();
  });
  return [button];
}

/** The curves, and what explains one (#2245): offered on its strip, so found by the same row. */
const ON_THE_BAR = [
  ...CURVES,
  ...LAYER_GROUPS.flatMap((group) => group.layers.filter(({ explains }) => explains !== undefined)),
];

/** The way to the curves through time (#2245), in Climate: they are ticked on the time bar. */
export function curvesDoor(shut: () => void): HTMLElement {
  const button = element(
    'button',
    {
      type: 'button',
      class: 'layer-stories',
      'data-words': ON_THE_BAR.map(({ label, summary }) => `${label} ${summary}`).join(' '),
    },
    uiIcon('layers', 18),
    element(
      'span',
      {},
      'Curves through time',
      element('small', {}, 'Air, sea level, carbon-14 and more, drawn along the time bar'),
    ),
    element('span', { 'aria-hidden': 'true' }, '→'),
  );
  button.addEventListener('click', () => {
    shut();
    openCurves();
  });
  return button;
}

/** Climate futures opened from its signpost (#2286), as a step of its own in history. */
export function aheadOpener(context: {
  readonly step: () => void;
  readonly store: { set(change: (state: ViewState) => ViewState): void };
}): () => void {
  return () => {
    context.step();
    context.store.set(futuresOpened);
  };
}

/**
 * A signpost to Climate futures (#2286), in Climate: not a switch, as it is of the years after
 * today. It names the year it takes the bar to, or the one it opens for where the bar is there.
 */
export function aheadDoor(
  shut: () => void,
  open: (() => void) | undefined,
): { readonly root: HTMLElement; render(year: number | null): void } {
  const where = element('small');
  const button = element(
    'button',
    {
      type: 'button',
      class: 'layer-stories',
      'data-words': AHEAD.map(({ about }) => about).join(' '),
    },
    uiIcon('explore', 18),
    element('span', {}, AHEAD.map(({ label }) => label).join(', '), where),
    element('span', { 'aria-hidden': 'true' }, '→'),
  );
  button.addEventListener('click', () => {
    shut();
    open?.();
  });
  return {
    root: button,
    /** The year on the bar where the paths cover it; null elsewhere, from where it goes to 2050. */
    render(year: number | null): void {
      where.textContent =
        year === null
          ? `On the time bar, past today. Go to ${String(FIRST_AHEAD)}`
          : `On the time bar, past today. Open for ${String(year)}`;
    },
  };
}

/**
 * The box that narrows the panel: a row shows while its words hold every word typed, and a
 * group while any of its rows show. `groups` are the panel's fieldsets of `.layer-item`s, and
 * the way to the stories.
 */
export function layerFilter(groups: readonly HTMLElement[]): HTMLElement {
  const box = element('input', {
    type: 'search',
    class: 'layers-filter',
    placeholder: 'Find a layer',
    'aria-label': 'Find a layer',
  });
  box.addEventListener('input', () => {
    const words = box.value.toLowerCase().split(/\s+/).filter(Boolean);
    for (const group of groups) {
      let any = false;
      for (const item of group.querySelectorAll<HTMLElement>('.layer-item, .layer-stories')) {
        const text = `${item.textContent} ${item.dataset['words'] ?? ''}`.toLowerCase();
        const shown = words.every((word) => text.includes(word));
        item.hidden = !shown;
        any ||= shown;
      }
      group.hidden = !any;
    }
  });
  return box;
}
