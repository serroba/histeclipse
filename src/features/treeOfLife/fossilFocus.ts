import type { Lineage, TrackPoint } from '../../data/lineages';
import { element } from '../../ui/dom';
import './fossilFocus.css';

interface Find {
  node: Lineage;
  point: TrackPoint;
  ma: number;
}

/** The selection stays in the date panel even when the pin is behind Earth or outside its time. */
export function fossilFocus(
  clearSelection: () => void,
  open: () => void,
  visit: (find: Find) => void,
): {
  root: HTMLElement;
  gap: HTMLElement;
  hide(): void;
  show(node: Lineage, ma: number, point?: TrackPoint): void;
} {
  const name = element('em');
  const tree = element('button', { type: 'button', class: 'focus-tree' }, 'Family tree');
  const clear = element('button', { type: 'button', class: 'focus-clear' }, '×');
  const back = element('button', { type: 'button', class: 'focus-return' });
  const status = element('span', { role: 'status' });
  const root = element(
    'div',
    { class: 'fossil-focus', hidden: '' },
    name,
    tree,
    clear,
    element('div', { class: 'focus-status' }, status, back),
  );
  const label = element('span');
  const visitSite = element('button', { type: 'button', class: 'sky-visit' });
  const gap = element('div', { class: 'sky-gap', hidden: '' }, label, visitSite);
  let last: Find | undefined;
  let destination: Find | undefined;
  tree.addEventListener('click', open);
  clear.addEventListener('click', clearSelection);
  function revisit() {
    if (destination) visit(destination);
  }
  back.addEventListener('click', revisit);
  visitSite.addEventListener('click', revisit);

  function hide() {
    root.hidden = true;
    destination = last = undefined;
  }
  function show(node: Lineage, ma: number, point?: TrackPoint) {
    gap.hidden = !!point;
    visitSite.hidden = !node.track.length;
    if (!node.track.length) {
      label.textContent = 'Select a genus or a fossil bead to find its sites.';
      hide();
      return;
    }
    root.hidden = false;
    if (name.textContent !== node.name) {
      name.textContent = node.name;
      clear.setAttribute('aria-label', 'Stop marking ' + node.name);
    }
    if (point) last = { node, ma, point };
    if (last?.node !== node) last = undefined;
    destination = last;
    if (!destination) {
      const nearest = node.track.reduce((a, b) =>
        Math.abs(a.ma - ma) <= Math.abs(b.ma - ma) ? a : b,
      );
      destination = { node, ma: nearest.ma, point: nearest };
    }
    const notice = 'No mapped ' + node.name + ' finds in this interval.';
    if (label.textContent !== notice) label.textContent = notice;
    const message = point ? '' : 'No mapped finds at this time';
    const action = point
      ? 'Centre on site'
      : (last ? 'Return to ' : 'Visit ') + String(destination.ma) + ' Ma';
    if (status.textContent !== message) status.textContent = message;
    if (back.textContent !== action) back.textContent = visitSite.textContent = action;
  }
  return { root, gap, show, hide };
}
