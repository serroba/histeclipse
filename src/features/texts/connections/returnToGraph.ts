import { element } from '../../../ui/dom';
import { followChoice } from '../../../ui/followChoice';

/** Keep the graph, open disclosures and camera alive in this page only. */
export function visitFromGraph(
  dialog: HTMLDialogElement,
  source: HTMLButtonElement,
  side: HTMLElement,
  label: string,
  visit: () => void,
  resume: () => void,
): AbortController {
  const scroll = side.scrollTop;
  function restore() {
    resume();
    side.scrollTop = scroll;
    source.focus({ preventScroll: true });
  }
  const historyVisit = followChoice(dialog, source, visit, side, restore);
  // A second visit to the same simulator scene may have no new history entry.
  const events = historyVisit ?? new AbortController();
  const { signal } = events;
  const key = performance.timeOrigin + performance.now();
  const here = () => (history.state as { graphVisit?: number } | null)?.graphVisit === key;
  if (historyVisit) history.replaceState({ ...history.state, graphVisit: key }, '');

  const back = element(
    'button',
    { type: 'button', class: 'cx-return' },
    element('span', {}, '← Connections'),
    element('span', {}, label),
  );
  const sheet = document.querySelector<HTMLDialogElement>('.why-dialog');
  const date = document.querySelector('.hud-when');
  function place() {
    if (signal.aborted || (historyVisit && !here())) {
      back.remove();
      return;
    }
    if (sheet?.open === true) sheet.querySelector('.famous-header')?.after(back);
    else date?.after(back);
  }
  back.addEventListener('click', () => {
    if (historyVisit && here()) history.back();
    else {
      events.abort();
      restore();
    }
  });
  const observer = new MutationObserver(place);
  if (sheet) observer.observe(sheet, { attributes: true, attributeFilter: ['open'] });
  window.addEventListener('popstate', place, { signal });
  signal.addEventListener('abort', () => {
    observer.disconnect();
    back.remove();
  });
  place();
  return events;
}
