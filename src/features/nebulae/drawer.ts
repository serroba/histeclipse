import { element } from '../../ui/dom';
import { dragSheet, type SheetPosition } from '../../ui/mobileSheet';
import type { Nebula } from './catalogue';

/** One phone sheet for the view controls, the evidence and the choice of nebula. */
export function nebulaDrawer(
  views: HTMLElement,
  choices: HTMLButtonElement[],
): {
  root: HTMLElement;
  describe(item: Nebula, content: HTMLElement[]): void;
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
  return {
    root,
    describe(item, content) {
      band.textContent = item.telescope + ' · ' + item.band;
      title.textContent = item.name;
      reading.replaceChildren(...content);
      // The whole panel scrolls on desktop. On phones the heading stays in reach.
      panel.scrollTop = reading.scrollTop = 0;
    },
  };
}
