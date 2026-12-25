/**
 * Curves on the time bar (#2245): which curves through time are drawn along it, ticked one by one.
 * The list opens in the bar itself, on rows of its own, so nothing covers it and the curves show
 * as they are ticked. A tick turns a layer on or off and moves nothing else.
 */

import { CURVES } from '../state/layerCatalog';
import type { Layer, Span } from '../state/viewState';
import { element } from './dom';
import { layerIcon, uiIcon } from './icons';
import './curvesMenu.css';

export interface CurvesMenu {
  readonly root: HTMLElement;
  /** The curves `span` draws, those in `layers` ticked; null where the bar has none to offer. */
  render(span: Span | null, layers: ReadonlySet<Layer>): void;
}

let made = 0;

export function createCurvesMenu(
  onCurve: (layer: Layer, on: boolean) => void,
  /** The book that says where a curve comes from, beside its name. */
  why: (layer: Layer, label: string) => HTMLElement,
): CurvesMenu {
  made += 1;
  const id = `curves-${String(made)}`;
  const count = element('span', { class: 'curves-count', hidden: '' });
  const toggle = element(
    'button',
    {
      type: 'button',
      class: 'curves-toggle',
      title: 'Curves through time',
      'aria-expanded': 'false',
      'aria-controls': id,
    },
    // On a narrow window it stands for the word, so the button takes no row of its own.
    layerIcon('radiocarbon'),
    element('span', { class: 'curves-word' }, 'Curves'),
    count,
    uiIcon('caret', 14),
  );
  const rows = CURVES.map((choice) => {
    const box = element('input', { type: 'checkbox', class: 'layer-box' });
    box.addEventListener('change', () => {
      onCurve(choice.id, box.checked);
    });
    const row = element(
      'div',
      { class: 'curves-row', 'data-layer': choice.id },
      element(
        'label',
        { title: choice.summary },
        box,
        layerIcon(choice.id),
        element('span', {}, choice.label),
      ),
      why(choice.id, choice.label),
    );
    return { choice, box, row };
  });
  const list = element(
    'div',
    {
      class: 'curves-list',
      id,
      role: 'group',
      'aria-label': 'Curves along the time bar',
      hidden: '',
    },
    ...rows.map(({ row }) => row),
  );
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    list.hidden = !open;
  });
  const root = element('div', { class: 'curves', hidden: '' }, toggle, list);
  return {
    root,
    render(span, layers) {
      root.hidden = span === null;
      if (span === null) return;
      let on = 0;
      for (const { choice, box, row } of rows) {
        const offered = choice.spans.includes(span);
        row.hidden = !offered;
        box.checked = layers.has(choice.id);
        if (box.checked && offered) on += 1;
      }
      count.hidden = on === 0;
      count.textContent = String(on);
    },
  };
}

/** Open the list on the time bar shown, unfolding what a phone folds it behind, and go to it. */
export function openCurves(page: ParentNode = document): void {
  const bar =
    page.querySelector<HTMLElement>('.deep-time:not([hidden])') ??
    page.querySelector<HTMLElement>('.holocene-bar');
  if (bar === null) return;
  if (bar.dataset['fold'] === 'folded') bar.querySelector<HTMLElement>('.bar-fold')?.click();
  if (bar.dataset['position'] === 'map') bar.querySelector<HTMLElement>('.deep-handle')?.click();
  const toggle = bar.querySelector<HTMLElement>('.curves-toggle');
  if (toggle?.getAttribute('aria-expanded') === 'false') toggle.click();
  toggle?.focus();
}
