import type { Discover, Discovery } from '../../explore/discoveries';
import { element } from '../../ui/dom';
import { uiIcon } from '../../ui/icons';

/** Mark only the history entry we leave. The query, focus target and scroll position
 * stay in this page, so a reload or a shared URL never opens someone's search. */
function follow(dialog: HTMLDialogElement, button: HTMLButtonElement, view: Discovery) {
  const scroll = dialog.scrollTop;
  const key = performance.timeOrigin + performance.now();
  const before = history.state as Record<string, unknown> | null;
  history.replaceState({ ...before, searchReturn: key }, '');
  dialog.close();
  view.open();
  const here = () => (history.state as { searchReturn?: number } | null)?.searchReturn === key;
  // Opening a picker, or picking the current view, may not navigate at all.
  if (here()) {
    history.replaceState(before, '');
    return;
  }
  const events = new AbortController();
  let returned = false;
  window.addEventListener(
    'popstate',
    () => {
      if (!button.isConnected) {
        events.abort();
        return;
      }
      if (here()) {
        returned = true;
        if (!dialog.open) dialog.showModal();
        dialog.scrollTop = scroll;
        button.focus({ preventScroll: true });
      } else if (returned) {
        returned = false;
        dialog.close();
      }
    },
    { signal: events.signal },
  );
  dialog.addEventListener(
    'close',
    () => {
      if (returned) events.abort();
    },
    { signal: events.signal },
  );
  return events;
}

/** Keep the matching actions stable while the bibliography and semantic results arrive. */
export function viewMatches(
  discover: Discover,
  input: HTMLInputElement,
): {
  root: HTMLElement;
  count(): number;
  show(query: string): void;
} {
  const root = element('section', { class: 'search-views', 'aria-label': 'Explore', hidden: '' });
  const heading = element('h3', {}, uiIcon('explore', 15), 'Explore');
  let last = '';
  let count = 0;
  let visit: AbortController | undefined;
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown' || event.isComposing || !count) return;
    event.preventDefault();
    root.querySelector('button')?.focus();
  });
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const buttons = [...root.querySelectorAll('button')];
    const at = buttons.findIndex((button) => button === event.target);
    const next = event.key === 'ArrowDown' ? buttons[at + 1] : (buttons[at - 1] ?? input);
    if (next) {
      event.preventDefault();
      next.focus();
    }
  });
  function button(view: Discovery) {
    const name = element('span', {}, view.label);
    if (view.detail !== undefined) name.append(element('small', {}, view.detail));
    const go = element(
      'button',
      { type: 'button' },
      name,
      element('span', { 'aria-hidden': 'true' }, '→'),
    );
    go.addEventListener('click', () => {
      const dialog = go.closest('dialog');
      if (dialog) {
        visit?.abort();
        visit = follow(dialog, go, view);
      }
    });
    return go;
  }
  return {
    root,
    count: () => count,
    show(query: string) {
      if (last === query) return;
      visit?.abort();
      last = query;
      const matches = query.trim() ? discover(query) : [];
      count = matches.length;
      root.hidden = !count;
      root.replaceChildren(heading, ...matches.map(button));
    },
  };
}
