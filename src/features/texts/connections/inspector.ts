import { element } from '../../../ui/dom';
import type { Anchor } from '../../../text/passages';
import { anchorLabel } from '../../../text/anchors';
import type { Branch, Mode } from './paths';
import type { Vertex } from './graph';
import { entry, marker } from './controls';
import { button } from './stage';

export function profile(
  node: Vertex,
  meta: HTMLElement,
  open: (a: Anchor, source: HTMLButtonElement) => void,
): HTMLElement {
  const title = element('h2', {}, node.title);
  meta.replaceChildren(marker(node.kind), node.kind === 'Author' ? 'Author credit' : node.kind);
  if (node.date) meta.append(' · ' + node.date.label);
  const panel = element('section', { class: 'cx-profile' }, title);
  const actions = element('div', { class: 'cx-actions' });
  const [first, ...rest] = node.anchors;
  if (first) {
    const visit = button('See in simulator', () => {
      open(first, visit);
    });
    visit.className = 'cx-visit';
    actions.append(visit);
    if (rest.length) {
      const choices = element('details', {}, element('summary', {}, 'Other views'));
      for (const anchor of rest) {
        const other = button(anchorLabel(anchor), () => {
          open(anchor, other);
        });
        choices.append(other);
      }
      actions.append(choices);
    }
  }
  if (node.url !== undefined)
    actions.append(
      element(
        'a',
        { href: node.url, target: '_blank', rel: 'noopener noreferrer' },
        node.kind === 'Paper' ? 'Read publication ↗' : 'Open source ↗',
      ),
    );
  panel.append(actions);
  if (node.text.length > 185) {
    const more = element(
      'details',
      { class: 'cx-more' },
      element('summary', {}, node.kind === 'Paper' ? 'Full citation' : 'Read more'),
      node.text,
    );
    panel.append(element('p', {}, node.text.slice(0, 182).replace(/\s+\S*$/u, '') + '…'), more);
  } else if (node.text) panel.append(element('p', {}, node.text));
  return panel;
}

export interface Choice {
  node: Vertex;
  detail: string;
}
export function listOf(
  items: Choice[],
  select: (n: Vertex) => void,
  hover: (n?: Vertex) => void,
  active?: Vertex,
  visible = 30,
): HTMLElement {
  const list = element('div', { class: 'cx-list' });
  let offset = 0;
  function append() {
    const batch = offset ? 30 : Math.max(30, visible);
    for (const { node, detail } of items.slice(offset, offset + batch)) {
      const row = entry(node, detail, () => {
        select(node);
      });
      if (node === active) row.setAttribute('aria-current', 'step');
      row.addEventListener('pointerenter', () => {
        hover(node);
      });
      row.addEventListener('pointerleave', () => {
        hover();
      });
      list.append(row);
    }
    offset += batch;
    if (items.length > offset) {
      const next = button('Show more', () => {
        next.remove();
        append();
      });
      list.append(next);
    }
  }
  append();
  return list;
}

export function pathChoices(path: Vertex[]): Choice[] {
  return path.map((node, i) => {
    const prev = path[i - 1];
    const label = prev?.links.find((l) => l.to === node)?.label ?? 'Start';
    return { node, detail: String(i + 1) + ' · ' + label + ' · ' + node.kind };
  });
}

export function pages(
  count: number,
  offset: number,
  size: number,
  change: (next: number) => void,
): HTMLElement {
  const prev = button(
    'Previous group',
    () => {
      change(offset - size);
    },
    '‹',
  );
  const next = button(
    'Next group',
    () => {
      change(offset + size);
    },
    '›',
  );
  prev.disabled = offset === 0;
  next.disabled = offset + size >= count;
  return element(
    'div',
    { class: 'cx-pages' },
    prev,
    element(
      'span',
      {},
      String(offset + 1) + '–' + String(Math.min(offset + size, count)) + ' of ' + String(count),
    ),
    next,
  );
}

/** Name the paper that joins a topic to each author credit. */
export function choices(mode: Mode, list: Branch[], ordered: Vertex[], offset: number): Choice[] {
  if (mode === 'Time')
    return ordered.slice(offset).map((node) => ({ node, detail: node.date?.label ?? '' }));
  const items: Choice[] = [];
  for (const { link, leaves } of list.slice(offset)) {
    items.push({ node: link.to, detail: link.label + ' · ' + link.to.kind });
    if (mode === 'People')
      for (const leaf of leaves) items.push({ node: leaf.to, detail: 'Via ' + link.to.title });
  }
  return items;
}

export function explainStep(side: HTMLElement, path: Vertex[], node: Vertex): void {
  const previous = path[path.indexOf(node) - 1];
  const relation = previous?.links.find((l) => l.to === node);
  if (previous && relation)
    side
      .querySelector('.cx-actions')
      ?.after(
        element(
          'p',
          { class: 'cx-reason' },
          previous.title,
          ' · ',
          relation.label.toLowerCase(),
          ' · ',
          node.title,
        ),
      );
}
