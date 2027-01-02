import { element } from '../../ui/dom';
import { dragSheet, type SheetPosition } from '../../ui/mobileSheet';
import type { Nebula } from './catalogue';

/** What the drawer tells of: a nebula, or the film that plays in its place. */
export interface Telling {
  readonly band: string;
  readonly title: string;
  readonly content: HTMLElement[];
}

/** One phone sheet for the view controls, the evidence and the choice of nebula. */
export function nebulaDrawer(
  views: HTMLElement,
  choices: HTMLButtonElement[],
): {
  root: HTMLElement;
  describe(item: Nebula, content: HTMLElement[]): void;
  /** Tell of something else for a while; with null, of the nebula again, where it was read. */
  cover: (telling: Telling | null) => void;
} {
  const band = element('div', { class: 'neb-band' });
  const title = element('h2');
  const reading = element('div', { class: 'neb-reading', id: 'neb-reading' });
  const toggle = element('button', {
    type: 'button',
    class: 'neb-fold',
    'aria-controls': reading.id,
  });
  const size = element('button', { type: 'button', class: 'neb-size' });
  const heading = element('div', { class: 'neb-heading' }, band, title, toggle, size);
  const panel = element('section', { class: 'neb-panel', 'aria-live': 'polite' }, heading, reading);
  const nav = element('nav', { 'aria-label': 'Nebulae' }, ...choices);
  const root = element('div', { class: 'neb-drawer' }, views, panel, nav);
  let position: SheetPosition = 'half';
  let previous: SheetPosition = 'half';

  function settle(where: SheetPosition) {
    position = where;
    if (where !== 'map') previous = where;
    root.style.removeProperty('height');
    delete root.dataset['sheet'];
    root.dataset['position'] = where;
    toggle.setAttribute('aria-expanded', String(where !== 'map'));
    toggle.setAttribute('aria-label', where === 'map' ? 'Show details' : 'Hide details');
    size.textContent = where === 'full' ? 'Half view' : 'Expand';
  }
  settle(position);
  toggle.onclick = () => {
    settle(position === 'map' ? previous : 'map');
  };
  size.onclick = () => {
    settle(position === 'full' ? 'half' : 'full');
  };
  // The wide layout has independent controls and no drawer box.
  function heights() {
    if (!root.offsetHeight) return null;
    const full = parseFloat(getComputedStyle(root).maxHeight);
    return { map: 48, half: Math.min(full, window.innerHeight * 0.27 + 94), full };
  }
  for (const handle of [heading, views, nav]) {
    dragSheet({ root, handle, heights, position: () => position, settle, late: true });
  }
  let own: Telling | undefined;
  let covered = false;
  // The whole panel scrolls on desktop. On phones the heading stays in reach.
  let read: readonly [number, number] = [0, 0];
  function tell(telling: Telling, [whole, text]: typeof read) {
    band.textContent = telling.band;
    title.textContent = telling.title;
    reading.replaceChildren(...telling.content);
    panel.scrollTop = whole;
    reading.scrollTop = text;
  }
  return {
    root,
    describe(item, content) {
      own = { band: item.telescope + ' · ' + item.band, title: item.name, content };
      read = [0, 0];
      if (!covered) tell(own, read);
    },
    cover(telling) {
      if (!covered) read = [panel.scrollTop, reading.scrollTop];
      covered = telling !== null;
      const now = telling ?? own;
      if (now) tell(now, covered ? [0, 0] : read);
    },
  };
}
