/**
 * Curves on the time bar (#2245): which curves through time are drawn along it, ticked one by one.
 * On a phone the checklist takes the place of a comparison. The curves stay selected while
 * the reader returns to the map.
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
  yearsTrack?: HTMLElement,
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
    ...(yearsTrack ? [element('span', { class: 'curves-done' }, 'Done')] : []),
    count,
    uiIcon('caret', 14),
  );
  const rows = curveRows(onCurve, why);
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
  const root = element('div', { class: 'curves', hidden: '' }, toggle, list);
  const comparison = yearsTrack && curveComparison(yearsTrack);
  function choose(open: boolean): void {
    toggle.setAttribute('aria-expanded', String(open));
    list.hidden = !open;
    if (!open) comparison?.done();
  }
  toggle.addEventListener('click', () => {
    choose(list.hidden === true);
  });
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && list.hidden === false) {
      toggle.focus();
      choose(false);
    }
  });
  return {
    root,
    render(span, layers) {
      root.hidden = span === null;
      if (span === null) {
        comparison?.count(0);
        return;
      }
      let on = 0;
      for (const { choice, box, row } of rows) {
        const offered = choice.spans.includes(span);
        row.hidden = !offered;
        box.checked = layers.has(choice.id);
        if (box.checked && offered) on += 1;
      }
      comparison?.count(span === 'years' ? on : 0);
      count.hidden = on === 0;
      count.textContent = String(on);
    },
  };
}

function curveRows(
  onCurve: (layer: Layer, on: boolean) => void,
  why: (layer: Layer, label: string) => HTMLElement,
) {
  return CURVES.map((choice) => {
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
}

/** Keep the years and all the selected records together when switching back to the map. */
function curveComparison(track: HTMLElement) {
  const view = element('button', {
    type: 'button',
    class: 'curves-view',
    'aria-expanded': 'true',
    'aria-controls': 'year-records',
  });
  const edit = element(
    'button',
    { type: 'button', class: 'curves-edit', 'aria-label': 'Edit curves' },
    'Edit',
  );
  const tools = element('div', { class: 'curves-tools', hidden: '' }, view, edit);
  track.querySelector('.history-lane')?.before(tools);
  function foldYear(): void {
    track
      .closest('.holocene-bar')
      ?.querySelector<HTMLElement>('.bar-fold[aria-expanded="true"]')
      ?.click();
  }
  let selected = 0;
  function show(open: boolean): void {
    view.setAttribute('aria-expanded', String(open));
    view.textContent = open ? 'Show map' : `View ${String(selected)} curves`;
  }
  // The same handle works by touch, click and keyboard. Leave a swipe
  // across a plot to the year slider, and a vertical one there to scrolling.
  let start: Touch | undefined;
  view.addEventListener(
    'touchstart',
    (event) => {
      start = event.touches.length === 1 ? event.touches[0] : undefined;
    },
    { passive: true },
  );
  view.addEventListener(
    'touchend',
    (event) => {
      const end = event.changedTouches[0];
      if (!start || !end) return;
      const dy = end.clientY - start.clientY;
      const dx = end.clientX - start.clientX;
      start = undefined;
      if (Math.abs(dy) < 28 || Math.abs(dx) >= Math.abs(dy)) return;
      if (event.cancelable) event.preventDefault();
      foldYear();
      show(dy < 0);
    },
    { passive: false },
  );
  view.addEventListener('click', () => {
    foldYear();
    show(view.getAttribute('aria-expanded') === 'false');
  });
  edit.addEventListener('click', () => {
    openCurves();
  });
  return {
    count(on: number) {
      if (selected === on) return;
      track
        .querySelector('.curve-detail[aria-expanded="true"]')
        ?.setAttribute('aria-expanded', 'false');
      selected = on;
      tools.hidden = on < 2;
      show(true);
    },
    done() {
      if (!view.checkVisibility()) return;
      show(true);
      foldYear();
      view.focus();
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
