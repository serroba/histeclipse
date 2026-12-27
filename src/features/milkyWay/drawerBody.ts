/**
 * What the Galaxy's drawer holds under its row (`galaxyTopics.ts`, #2333): the open topic's key,
 * what the pattern means, its list and whom to credit; or "Where am I?", the Galaxy face on with
 * the Sun's place in it (`galaxyPanel.ts`), and in deep time where the Sun was then.
 */

import type { GalaxyTopic } from '../../state/slices/galaxy';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { blackHoleRows } from './blackHoleList';
import { halfWithin, KNOWN_HOLES, WINDS_ROW, type DrawerTopic } from './drawerTopics';
import { galaxyMapParts, type GalaxyView } from './galaxyPanel';
import { rowButton, rowList } from './galaxyRows';
import type { DrawerShown } from './galaxyTopics';
import { colourSwitch } from './starColours';

/** What the body's own buttons do. */
export interface BodyDoes {
  readonly close: () => void;
  readonly resize: () => void;
  readonly pickHole: (key: string) => void;
  readonly pickArm: (arm: string | null) => void;
}

/** The key: each colour in the picture and what it stands for. */
function keyOf(topic: DrawerTopic): HTMLElement[] {
  return topic.key.map(({ kind, text }) =>
    element(
      'li',
      { 'data-kind': kind },
      element('span', { class: 'galaxy-row-mark', 'aria-hidden': 'true' }),
      text,
    ),
  );
}

/** "Where am I?": the map, the Sun's place in words, and the way in among its neighbours. */
function whereParts(pickArm: (arm: string | null) => void) {
  const map = galaxyMapParts(pickArm);
  const root = element(
    'div',
    { class: 'galaxy-where galaxy-drawer-where galaxy-rows', hidden: '' },
    map.menu,
    ...map.rest,
    element('h3', {}, 'From here'),
    rowList([
      rowButton({
        name: 'Nearby systems',
        kind: 'planets',
        note: 'Go in among the Sun’s neighbours',
        to: { 'data-pick': 'galaxy:nearby' },
      }),
    ]),
  );
  return {
    root,
    show(view: GalaxyView): void {
      map.update(root, view);
    },
  };
}

/** The black holes' lines: the comparison of winds, the best known, then all of them. */
function holeLines(holes: ReturnType<typeof blackHoleRows>): HTMLElement[] {
  return [
    element('h3', {}, 'Compare'),
    rowList([rowButton(WINDS_ROW)]),
    element('h3', {}, 'Best known'),
    rowList(KNOWN_HOLES.map(rowButton)),
    element('h3', {}, 'All of them'),
    holes.orders,
    holes.body,
  ];
}

/** The drawer's parts under the row. */
export function drawerBody(does: BodyDoes): {
  readonly root: HTMLElement;
  /** What takes picks: the lists and the map. */
  readonly picks: HTMLElement;
  readonly size: HTMLButtonElement;
  /** The topic's words and list; the black holes' as far as their file has come. */
  fill(topic: DrawerTopic, shown: DrawerShown): void;
  /** The map in place of a topic. */
  where(view: GalaxyView): void;
} {
  const title = element('h2', { 'aria-live': 'polite' });
  const size = element('button', { type: 'button', class: 'galaxy-drawer-size' });
  const shut = element(
    'button',
    { type: 'button', class: 'galaxy-drawer-close', 'aria-label': 'Close' },
    '×',
  );
  size.addEventListener('click', does.resize);
  shut.addEventListener('click', does.close);
  const key = element('ul', { class: 'galaxy-drawer-key' });
  const said = element('p', { class: 'galaxy-drawer-said' });
  const list = element('div', { class: 'galaxy-drawer-list galaxy-rows' });
  const sources = element('p', { class: 'galaxy-drawer-sources' });
  // What the colours say, in Stars: its key and its words go by the choice (`starColours.ts`).
  const colours = colourSwitch();
  const topical = element('div', {}, colours.root, key, said, list, sources);
  const where = whereParts(does.pickArm);
  const holes = blackHoleRows(does.pickHole);
  const scroll = element('div', { class: 'galaxy-drawer-scroll' }, topical, where.root);
  const root = element(
    'div',
    { class: 'galaxy-drawer-body', id: 'galaxy-drawer-body', hidden: '' },
    element('header', {}, title, size, shut),
    scroll,
  );
  let filled: GalaxyTopic | 'where' | null = null;
  return {
    root,
    picks: scroll,
    size,
    fill(topic, { holes: all, load, want, colourBy }) {
      if (topic.rows === null && all === null) want?.();
      const told = colours.tell(topic, colourBy);
      topical.hidden = false;
      where.root.hidden = true;
      if (filled !== topic.id) {
        filled = topic.id;
        title.textContent = topic.label;
        list.replaceChildren(
          ...(topic.rows === null
            ? holeLines(holes)
            : topic
                .rows()
                .flatMap(({ heading, rows }) => [
                  element('h3', {}, heading),
                  rowList(rows.map(rowButton)),
                ])),
        );
        sources.replaceChildren(...citedText(topic.sources));
        scroll.scrollTop = 0;
      }
      const more = topic.rows === null && all !== null ? [' ', halfWithin(all)] : [];
      key.replaceChildren(...keyOf(told));
      said.replaceChildren(...citedText(told.said), ...more);
      if (topic.rows === null) holes.fill(all, load);
    },
    where(view) {
      topical.hidden = true;
      where.root.hidden = false;
      if (filled !== 'where') {
        filled = 'where';
        title.textContent = 'Where am I?';
        scroll.scrollTop = 0;
      }
      where.show(view);
    },
  };
}
