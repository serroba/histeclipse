/**
 * A line of one of the Galaxy's lists: a mark in its kind's colour, its name, what it is, and two
 * figures at the right. The list of black holes (`blackHoleList.ts`) and the drawer's topics
 * (`galaxyDrawer.ts`) are made of them, so every list reads alike.
 */

import { element } from '../../ui/dom';
import './galaxyRows.css';

export interface GalaxyRow {
  readonly name: string;
  /** What colours its mark: a black hole's kind, `nebula`, `arm` or `planets`. */
  readonly kind: string;
  /** Under the name: what it is. */
  readonly note?: string;
  /** At the right, the first over the second. */
  readonly first?: string;
  readonly second?: string;
  /** What a tap picks, where the list's host takes picks: `data-pick` or `data-nebula`. */
  readonly to?: Readonly<Record<string, string>>;
}

const part = (style: string, text: string | undefined): HTMLElement[] =>
  text === undefined ? [] : [element('span', { class: style }, text)];

export function rowButton(row: GalaxyRow): HTMLButtonElement {
  return element(
    'button',
    { type: 'button', 'data-kind': row.kind, ...row.to },
    element('span', { class: 'galaxy-row-mark', 'aria-hidden': 'true' }),
    element('strong', {}, row.name),
    ...part('galaxy-row-note', row.note),
    ...part('galaxy-row-first', row.first),
    ...part('galaxy-row-second', row.second),
  );
}

/** The lines as a list. */
export function rowList(rows: readonly HTMLElement[]): HTMLUListElement {
  return element('ul', {}, ...rows.map((row) => element('li', {}, row)));
}
