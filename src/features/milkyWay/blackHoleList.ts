/**
 * The Milky Way's weighed black holes as a list to browse: the nearest first, the heaviest first,
 * or by kind; choosing one goes to it. Sagittarius A* is among them, and the one in Omega Centauri
 * that teams do not agree on. The kinds' colours are the rings' in the Galaxy (`blackHoleDots.ts`),
 * so the list is their key too.
 */

import { valueOf, type BlackHole, type BlackHoleKind } from '../../data/blackHoles';
import type { LayerLoad } from '../../state/activeLayers';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { BLACK_HOLE_KINDS, briefDistance, briefMass } from './blackHoleFacts';
import { overflow } from './overflow';
import { rowButton, rowList } from './galaxyRows';
import { OMEGA_CENTAURI_AT, OMEGA_CENTAURI_ROW } from './omegaCentauri';
import './blackHoleList.css';

type Order = 'nearest' | 'heaviest' | 'kind';

const ORDERS: readonly (readonly [Order, string])[] = [
  ['nearest', 'Nearest'],
  ['heaviest', 'Heaviest'],
  ['kind', 'Kind'],
];

interface Row {
  readonly key: string;
  readonly name: string;
  readonly kind: BlackHoleKind | 'giant' | 'middle';
  readonly mass: string;
  readonly distance: string;
  readonly kpc: number;
  readonly suns: number;
}

/** Sagittarius A*, as its own card has it (`galaxyCards.ts`). */
const GIANT: Row = {
  key: 'centre',
  name: 'Sagittarius A*',
  kind: 'giant',
  mass: '4 million Suns',
  distance: '26,700 light-years',
  kpc: 8.178,
  suns: 4e6,
};

/** The disputed one, as its own card has it (`omegaCentauri.ts`). */
const MIDDLE: Row = {
  key: OMEGA_CENTAURI_AT.key,
  name: OMEGA_CENTAURI_AT.name,
  kind: 'middle',
  mass: OMEGA_CENTAURI_ROW.mass,
  distance: OMEGA_CENTAURI_ROW.distance,
  kpc: OMEGA_CENTAURI_AT.kpc,
  suns: OMEGA_CENTAURI_ROW.suns,
};

const KINDS = ['giant', 'middle', 'quiet', 'xray', 'lone'] as const;
const LABELS: Readonly<Record<Row['kind'], string>> = {
  giant: 'The giant at the centre',
  middle: OMEGA_CENTAURI_ROW.note,
  quiet: BLACK_HOLE_KINDS.quiet.label,
  xray: BLACK_HOLE_KINDS.xray.label,
  lone: BLACK_HOLE_KINDS.lone.label,
};

/** The rows in an order, under headings where it has them. */
function listed(
  holes: readonly BlackHole[],
  order: Order,
): readonly { readonly heading: string | null; readonly rows: readonly Row[] }[] {
  const rows: Row[] = [
    GIANT,
    MIDDLE,
    ...holes.map((hole) => ({
      key: hole.key,
      name: hole.name,
      kind: hole.kind,
      mass: briefMass(hole),
      distance: briefDistance(hole),
      kpc: valueOf(hole.kpc),
      suns: valueOf(hole.suns),
    })),
  ];
  if (order === 'heaviest') return [{ heading: null, rows: rows.sort((a, b) => b.suns - a.suns) }];
  rows.sort((a, b) => a.kpc - b.kpc);
  if (order === 'nearest') return [{ heading: null, rows }];
  return KINDS.map((kind) => {
    const of = rows.filter((row) => row.kind === kind);
    return { heading: `${LABELS[kind]} (${String(of.length)})`, rows: of };
  });
}

export interface BlackHoleList {
  /** Open it, or fill it as the file loads: `holes` null until then, `load` how that stands. */
  show(holes: readonly BlackHole[] | null, load: LayerLoad | null): void;
  readonly isOpen: () => boolean;
}

/** What stands in the list's place until its file is here. */
function waiting(load: LayerLoad | null): HTMLParagraphElement {
  if (load?.state !== 'failed') return element('p', { role: 'status' }, 'Loading…');
  const again = element('button', { type: 'button' }, 'Try again');
  again.addEventListener('click', load.retry);
  return element('p', { role: 'status' }, 'The list could not be loaded. ', again);
}

/** What the list says of them all, with whom to credit for how many there must be. */
export const BLACK_HOLES_SAID =
  'Every one weighed so far, and one in Omega Centauri that teams disagree about. The Galaxy is expected to hold tens to hundreds of millions ([El-Badry and others, 2026](elBadry2026LongPeriod)).';

/** The dialog round the list: its title, what it holds, and the orders to pick. */
function framed(close: HTMLElement, orders: HTMLElement, body: HTMLElement): HTMLDialogElement {
  return element(
    'dialog',
    { class: 'black-holes', 'aria-labelledby': 'black-holes-title' },
    element(
      'header',
      {},
      element('h2', { id: 'black-holes-title' }, 'Black holes of the Milky Way'),
      close,
    ),
    element('p', {}, ...citedText(BLACK_HOLES_SAID)),
    orders,
    body,
  );
}

export interface BlackHoleRows {
  /** The orders to pick from, and the list under them. */
  readonly orders: HTMLElement;
  readonly body: HTMLElement;
  /** Fill it, or say how its file stands: `holes` null until it is here. */
  fill(holes: readonly BlackHole[] | null, load: LayerLoad | null): void;
}

/** The list itself, in a dialog or in the Galaxy's drawer: `choose` is told the one tapped. */
export function blackHoleRows(choose: (key: string) => void): BlackHoleRows {
  let order: Order = 'nearest';
  let shown: readonly BlackHole[] | null = null;
  let loading: LayerLoad | null = null;
  const body = element('div', { class: 'black-holes-body galaxy-rows' });
  const buttons = ORDERS.map(([id, label]) => {
    const button = element('button', { type: 'button' }, label);
    button.addEventListener('click', () => {
      order = id;
      fill();
      body.scrollTop = 0;
    });
    return { id, button };
  });

  function line(row: Row): HTMLButtonElement {
    const stream = overflow(row.key);
    const button = rowButton({
      name: row.name,
      kind: row.kind,
      note: stream
        ? [stream.alias, 'Follow the gas stream'].filter(Boolean).join(' · ')
        : LABELS[row.kind],
      first: row.mass,
      second: row.distance,
    });
    button.dataset['hole'] = row.key;
    button.addEventListener('click', () => {
      choose(row.key);
    });
    return button;
  }

  function fill(): void {
    for (const { id, button } of buttons) button.setAttribute('aria-pressed', String(id === order));
    if (shown === null) {
      body.replaceChildren(waiting(loading));
      return;
    }
    body.replaceChildren(
      ...listed(shown, order).flatMap(({ heading, rows }) => [
        ...(heading === null ? [] : [element('h3', {}, heading)]),
        rowList(rows.map(line)),
      ]),
    );
  }

  return {
    orders: element(
      'div',
      { class: 'black-holes-order', role: 'group', 'aria-label': 'Order' },
      ...buttons.map(({ button }) => button),
    ),
    body,
    fill(holes, load) {
      if (holes !== null && holes === shown) return;
      shown = holes;
      loading = load;
      fill();
    },
  };
}

export function blackHoleList(choose: (key: string) => void): BlackHoleList {
  const close = element(
    'button',
    { type: 'button', class: 'black-holes-close', 'aria-label': 'Close the black holes' },
    '×',
  );
  const rows = blackHoleRows((key) => {
    dialog.close();
    choose(key);
  });
  const dialog = framed(close, rows.orders, rows.body);
  close.addEventListener('click', () => {
    dialog.close();
  });
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });
  document.body.append(dialog);
  return {
    show(holes, load) {
      rows.fill(holes, load);
      if (!dialog.open) dialog.showModal();
    },
    isOpen: () => dialog.open,
  };
}
