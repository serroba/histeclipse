/**
 * The glass (#2062) in the carbon budget's panel: one of all CO₂ counted so far, or past today
 * four side by side, one for each group of the IPCC's pathways. Tapping one says when it reaches
 * net zero and how warm it gets.
 */

import { element } from '../../ui/dom';
import type { Glass, GlassLine, GlassView } from './glassModel';
import './glass.css';

const percent = (part: number): string => `${(part * 100).toFixed(2)}%`;

/** A mark across or in a glass, `from` its bottom, and as tall as `size` says. */
function mark(name: string, from: number, size?: number): HTMLElement {
  const node = element('span', { class: name });
  node.style.bottom = percent(from);
  if (size !== undefined) node.style.height = percent(Math.max(0, size));
  return node;
}

function filled(glass: Glass, lines: readonly GlassLine[]): HTMLElement {
  const { counted, level, peak, range } = glass;
  return element(
    'span',
    { class: 'glass-walls', 'aria-hidden': 'true' },
    mark('glass-counted', 0, counted),
    ...(level > counted ? [mark('glass-modelled', counted, level - counted)] : []),
    ...(peak > level ? [mark('glass-taken', level, peak - level)] : []),
    ...(range === null ? [] : [mark('glass-range', range.low, range.high - range.low)]),
    ...lines.map(({ at }) => mark('glass-line', at)),
  );
}

function words({ name, amount, doing }: Glass): HTMLElement[] {
  return [
    element('span', { class: 'glass-name' }, name),
    element('strong', {}, amount),
    element('span', { class: 'glass-doing' }, doing),
  ];
}

/** What the marks in the glasses are, past today. */
function key(): HTMLElement {
  const items = [
    ['counted', 'Counted'],
    ['modelled', 'Modelled'],
    ['taken', 'Taken back out'],
    ['range', '90% of runs'],
  ] as const;
  return element(
    'ul',
    { class: 'glass-key' },
    ...items.map(([id, name]) =>
      element('li', {}, element('span', { class: `glass-swatch glass-${id}` }), name),
    ),
  );
}

export interface GlassPart {
  readonly root: HTMLElement;
  readonly show: (view: GlassView | null) => void;
}

export function glassPart(): GlassPart {
  const title = element('p', { class: 'budget-title' });
  const row = element('div', { class: 'glass-row' });
  const about = element('p', { class: 'glass-about', 'aria-live': 'polite' });
  const below = element('div', {});
  const root = element('div', { class: 'budget-glass', hidden: '' }, title, row, below);
  let picked: Glass['id'] | null = null;
  let latest: GlassView | null = null;

  function draw(): void {
    root.hidden = latest === null;
    if (latest === null) return;
    const { glasses, lines, note } = latest;
    title.hidden = latest.title === null;
    title.textContent = latest.title;
    // The buttons are made anew each year: the one in use keeps the focus.
    const focused = row.contains(document.activeElement)
      ? document.activeElement?.getAttribute('data-glass')
      : null;
    const scale = element('span', { class: 'glass-scale', 'aria-hidden': 'true' });
    for (const { name, at } of lines) {
      const label = mark('glass-label', at);
      label.textContent = name;
      scale.append(label);
    }
    const made = glasses.map((glass) => {
      const inside = [
        filled(glass, lines),
        element('span', { class: 'glass-words' }, ...words(glass)),
      ];
      if (glass.about === null) return element('div', { class: 'glass-one' }, ...inside);
      const button = element(
        'button',
        {
          type: 'button',
          class: 'glass-one',
          'data-glass': glass.id,
          'aria-pressed': String(glass.id === picked),
        },
        ...inside,
      );
      button.addEventListener('click', () => {
        picked = picked === glass.id ? null : glass.id;
        draw();
        // The words are below the glasses, which can fill the panel by themselves.
        about.scrollIntoView({ block: 'nearest' });
      });
      return button;
    });
    row.classList.toggle('is-counted', glasses.length === 1);
    row.replaceChildren(scale, ...made);
    if (focused !== null && focused !== undefined)
      row.querySelector<HTMLElement>(`[data-glass="${focused}"]`)?.focus();
    const said =
      glasses.find(({ id }) => id === picked)?.about ??
      'Tap a glass to see when it reaches net zero. All four show, whichever path the bar follows.';
    if (about.textContent !== said) about.textContent = said;
    below.replaceChildren(
      ...(glasses.length === 1 ? [] : [about, key()]),
      element('p', { class: 'glass-note' }, note),
    );
  }

  return {
    root,
    show(view) {
      latest = view;
      draw();
    },
  };
}
