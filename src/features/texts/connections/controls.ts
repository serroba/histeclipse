import { element } from '../../../ui/dom';
import { uiIcon } from '../../../ui/icons';
import type { Vertex, Kind } from './graph';
import { button } from './stage';
import { MODES, type Mode } from './paths';
import { colors } from './draw';

export function marker(kind: Kind): HTMLElement {
  const dot = element('span', { class: 'cx-dot', 'aria-hidden': 'true' });
  dot.style.backgroundColor = colors[kind];
  return dot;
}

export function entry(node: Vertex, detail: string, choose: () => void): HTMLButtonElement {
  const row = button(node.title, choose, '');
  row.className = 'cx-row';
  row.append(marker(node.kind), element('span', {}, node.title, element('small', {}, detail)));
  return row;
}

export function search(
  find: (q: string) => Vertex[],
  select: (node: Vertex) => void,
): { root: HTMLElement; box: HTMLInputElement; show(): void; close(): void } {
  const box = element('input', {
    type: 'search',
    placeholder: 'Find a topic, paper, name or view…',
    'aria-label': 'Find a connection',
    autocomplete: 'off',
  });
  const options = element('div', { class: 'cx-options', hidden: '' });
  const root = element('div', { class: 'cx-finder' }, uiIcon('search', 17), box, options);
  function close() {
    options.hidden = true;
  }
  function show() {
    const matches = find(box.value);
    options.replaceChildren(
      ...matches.map((n) =>
        entry(n, n.kind, () => {
          close();
          box.value = '';
          select(n);
        }),
      ),
    );
    if (!matches.length) options.append(element('p', {}, 'No matches. Try a shorter name.'));
    options.hidden = !box.value.trim();
  }
  box.addEventListener('input', show);
  box.addEventListener('focus', show);
  root.addEventListener('focusout', (e) => {
    if (!root.contains(e.relatedTarget as Node | null)) close();
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && options.hidden === false) {
      e.preventDefault();
      close();
      return;
    }
    if (e.key === 'Enter' && e.target === box && options.hidden === false) {
      e.preventDefault();
      options.querySelector('button')?.click();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    if (options.hidden !== false) show();
    const all = [box, ...options.querySelectorAll('button')];
    const next = all.indexOf(e.target as HTMLButtonElement) + (e.key === 'ArrowDown' ? 1 : -1);
    all[(next + all.length) % all.length]?.focus();
  });
  return { root, box, show, close };
}

export function modes(change: (mode: Mode) => void): { root: HTMLElement; show(mode: Mode): void } {
  const tabs = MODES.map((mode) =>
    button(mode, () => {
      change(mode);
    }),
  );
  const root = element('nav', { 'aria-label': 'Connection views', class: 'cx-modes' }, ...tabs);
  return {
    root,
    show(mode: Mode) {
      for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.textContent === mode));
    },
  };
}

function key(): HTMLElement {
  const legend = element('div', { class: 'cx-key' });
  for (const kind of Object.keys(colors) as Kind[])
    legend.append(element('span', {}, marker(kind), kind));
  const help = element(
    'details',
    { class: 'cx-help' },
    element('summary', {}, 'How to read'),
    element(
      'div',
      {},
      element(
        'p',
        {},
        'Drag to orbit. Scroll or pinch to zoom. Select a point to move closer, or choose it in the list.',
      ),
      element(
        'p',
        {},
        'Solid lines show citations or author credits. Dashes show a view inside a topic or further reading. Dots show similar text.',
      ),
      element(
        'p',
        {},
        'Each step follows one link in either direction. Paths skip suggested reading, similar wording and intermediate author names. Shared sources alone cannot establish cause and effect.',
      ),
    ),
  );
  return element('footer', {}, legend, help);
}

export function connectionDialog(
  header: HTMLElement,
  controls: HTMLElement[],
  scene: HTMLElement[],
): HTMLDialogElement {
  return element(
    'dialog',
    { class: 'cx', 'aria-label': 'Connections' },
    header,
    element('main', {}, element('div', { class: 'cx-toolbar' }, ...controls), ...scene, key()),
  );
}
