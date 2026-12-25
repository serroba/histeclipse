/** One alphabetical index of the views, specialist tools and layers in Explore (#1870).
 * Build it on first use. A named view and a layer can have different time policies. */
import { DESTINATIONS, TYRANNOSAURUS, type Destination } from '../../explore/destinations';
import { TOPICS } from '../../explore/topics';
import { subjectsIn, subjectTime } from '../../explore/subjects';
import { parseMoment } from '../../state/url';
import type { Layer, Span } from '../../state/viewState';
import { formatDate, formatMa } from '../../time/format';
import { element } from '../../ui/dom';
import { followChoice } from '../../ui/followChoice';
import { layerIcon, uiIcon } from '../../ui/icons';
import type { ExploreActions } from './explorePanel';

export function destinationTime(destination: Destination): string {
  const view = new URLSearchParams(destination.view);
  const time = view.get('t');
  if (time !== null) return formatDate(parseMoment(time, null));
  const ma = view.get('ma');
  return ma === null ? 'the current time' : formatMa(Number(ma));
}

interface Row {
  readonly label: string;
  readonly detail: string;
  readonly layer?: Layer;
  readonly story?: boolean;
  readonly open: () => void;
}

function title(text: string): string {
  const name = text.replace(/^(The |A )/, '');
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function rows(actions: ExploreActions): Row[] {
  const views: Row[] = DESTINATIONS.map((destination) => ({
    label: destination === TYRANNOSAURUS ? 'T. rex to the impact' : title(destination.label),
    detail: 'Go to ' + destinationTime(destination),
    open: () => {
      actions.onDestination(destination);
    },
  }));
  for (const entry of actions.entries ?? []) {
    views.push({ label: title(entry.label), detail: entry.action, open: entry.open });
  }
  for (const { label, layer, story } of TOPICS.flatMap(subjectsIn)) {
    views.push({
      label: title(label),
      layer,
      story,
      detail: '',
      open: () => {
        actions.onSubject?.(layer);
      },
    });
  }
  return views.sort((a, b) => a.label.localeCompare(b.label, 'en'));
}

const RANGES = ['A–D', 'E–H', 'I–M', 'N–R', 'S–Z'];

function ranges(list: HTMLElement, buttons: HTMLButtonElement[]) {
  const nav = element('nav', { class: 'catalogue-ranges', 'aria-label': 'Jump to a letter' });
  for (const range of RANGES) {
    const jump = element('button', { type: 'button' }, range);
    jump.addEventListener('click', () => {
      const first = buttons.find((button) => button.textContent.charAt(0) >= range.charAt(0));
      if (!first) return;
      list.scrollTop = first.offsetTop;
      first.focus({ preventScroll: true });
    });
    nav.append(jump);
  }
  return nav;
}

function createCatalogue(actions: ExploreActions, dialog: HTMLDialogElement, reopen: () => void) {
  const list = element('ul', { class: 'catalogue-list', 'aria-label': 'All views and layers' });
  const buttons: HTMLButtonElement[] = [];
  const layers = new Map<Layer, { readonly detail: HTMLElement; readonly kind: string }>();
  let last: HTMLButtonElement | undefined;
  let visit: AbortController | undefined;
  let shown: Span | undefined;
  for (const row of rows(actions)) {
    const detail = element('small', {}, row.detail);
    if (row.layer) layers.set(row.layer, { detail, kind: row.story === true ? 'Story' : 'Layer' });
    const button = element(
      'button',
      { type: 'button' },
      row.layer ? layerIcon(row.layer, 18) : uiIcon('explore', 18),
      element('span', {}, row.label, detail),
      element('span', { 'aria-hidden': 'true' }, '→'),
    );
    button.addEventListener('click', () => {
      visit?.abort();
      last = button;
      visit = followChoice(dialog, button, row.open, list, reopen);
    });
    buttons.push(button);
    list.append(element('li', {}, button));
  }
  const nav = ranges(list, buttons);
  dialog.append(nav, list);
  function update(span: Span) {
    if (shown === span) return;
    shown = span;
    for (const [layer, { detail, kind }] of layers)
      detail.textContent = kind + ' · ' + subjectTime(layer, span);
  }
  return {
    update,
    show(span: Span) {
      nav.hidden = false;
      list.hidden = false;
      update(span);
    },
    hide() {
      visit?.abort();
      nav.hidden = true;
      list.hidden = true;
    },
    focus() {
      (last ?? buttons[0])?.focus({ preventScroll: true });
    },
  };
}

/** Keep both positions while switching between topics and the index. */
export function wireCatalogue(
  actions: ExploreActions,
  panel: { dialog: HTMLDialogElement; index: HTMLButtonElement; list: HTMLElement },
  topics: HTMLElement,
  reopen: () => void,
): { focus(): boolean; update(span: Span): void } {
  let span: Span = 'years';
  let catalogue: ReturnType<typeof createCatalogue> | undefined;
  const { dialog, index, list } = panel;
  index.addEventListener('click', () => {
    const show = list.hidden === false;
    list.hidden = show;
    topics.hidden = show;
    index.textContent = show ? 'Topics' : 'A–Z index';
    if (show) {
      catalogue ??= createCatalogue(actions, dialog, reopen);
      catalogue.show(span);
    } else catalogue?.hide();
  });
  return {
    focus() {
      if (list.hidden !== true) return false;
      catalogue?.focus();
      return true;
    },
    update(next: Span) {
      if (span === next) return;
      span = next;
      if (list.hidden === true) catalogue?.update(span);
    },
  };
}
