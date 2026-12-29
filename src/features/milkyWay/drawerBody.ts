/**
 * What the Galaxy's drawer holds under its row (`galaxyTopics.ts`, #2333): the open topic's key,
 * what the pattern means, its list and whom to credit; or "Where am I?", the Galaxy face on with
 * the Sun's place in it (`galaxyPanel.ts`), and in deep time where the Sun was then.
 */

import type { GalaxyTopic } from '../../state/slices/galaxy';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { blackHoleRows } from './blackHoleList';
import {
  halfWithin,
  KNOWN_HOLES,
  nearbyDetails,
  NEARBY_SYSTEMS,
  STREAM_ROW,
  WINDS_ROW,
  type DrawerTopic,
} from './drawerTopics';
import { galaxyMapParts, type GalaxyView } from './galaxyPanel';
import { rowButton, rowList } from './galaxyRows';
import type { DrawerShown } from './galaxyTopics';
import { hereBody, type GalaxyFound } from './hereBody';
import { colourSwitch } from './starColours';

/** What the body's own buttons do. */
export interface BodyDoes {
  readonly close: () => void;
  readonly resize: () => void;
  readonly pickHole: (key: string) => void;
  readonly pickArm: (arm: string | null) => void;
  /** Open a topic: the way from what a tap found to the whole list of its kind. */
  readonly choose: (topic: GalaxyTopic) => void;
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
    rowList([rowButton(NEARBY_SYSTEMS)]),
  );
  return {
    root,
    show(view: GalaxyView): void {
      map.update(root, view);
    },
  };
}

/** Keep the gas stream in reach at half height, ahead of the census and its full list. */
function holeLines(holes: ReturnType<typeof blackHoleRows>, said: HTMLElement): HTMLElement[] {
  return [
    rowList([rowButton(STREAM_ROW), rowButton(WINDS_ROW)]),
    element('h3', {}, 'Best known'),
    rowList(KNOWN_HOLES.map(rowButton)),
    element('h3', {}, 'All of them'),
    said,
    holes.orders,
    holes.body,
  ];
}

/** A topic's list: the black holes' own, or its lines under their headings. */
function listOf(
  topic: DrawerTopic,
  holes: ReturnType<typeof blackHoleRows>,
  said: HTMLElement,
): HTMLElement[] {
  if (topic.rows === null) return holeLines(holes, said);
  return [
    said,
    ...topic
      .rows()
      .flatMap(({ heading, rows }) => [element('h3', {}, heading), rowList(rows.map(rowButton))]),
  ];
}

/** The drawer's parts under the row. */
export function drawerBody(does: BodyDoes): {
  readonly root: HTMLElement;
  /** What takes picks: the lists and the map. */
  readonly picks: HTMLElement;
  readonly header: HTMLElement;
  readonly size: HTMLButtonElement;
  /** The topic's words and list; the black holes' as far as their file has come. */
  fill(topic: DrawerTopic, shown: DrawerShown, nearby: boolean): void;
  /** The map in place of a topic. */
  where(view: GalaxyView): void;
  /** What a tap on the Galaxy found, in place of a topic (#2334). */
  here(found: GalaxyFound): void;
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
  const topical = element('div', {}, colours.root, colours.chart, key, list, sources);
  const where = whereParts(does.pickArm);
  const here = hereBody(does.choose);
  const holes = blackHoleRows(does.pickHole);
  const panes = [topical, where.root, here.root];
  const header = element('header', {}, title, size, shut);
  const scroll = element('div', { class: 'galaxy-drawer-scroll' }, ...panes);
  const root = element(
    'div',
    { class: 'galaxy-drawer-body', id: 'galaxy-drawer-body', hidden: '' },
    header,
    scroll,
  );
  let filled: GalaxyTopic | 'where' | 'here' | null = null;
  /** One pane at a time, under its title, from its top when it is new. */
  function turnTo(pane: HTMLElement, what: NonNullable<typeof filled>, name: string): boolean {
    for (const each of panes) each.hidden = each !== pane;
    if (filled === what && title.textContent === name) return false;
    filled = what;
    title.textContent = name;
    scroll.scrollTop = 0;
    return true;
  }
  return {
    root,
    picks: scroll,
    header,
    size,
    fill(base, shown, nearby) {
      const topic = nearby ? nearbyDetails(base) : base;
      const { holes: all, load, want } = shown;
      if (topic.rows === null && all === null) want?.();
      const told = colours.tell(topic, shown);
      if (turnTo(topical, topic.id, topic.label)) {
        list.replaceChildren(...listOf(topic, holes, said));
        if (nearby && topic.id === 'black-holes') list.prepend(element('h3', {}, base.label));
        sources.replaceChildren(...citedText(topic.sources));
      }
      const more = topic.rows === null && all !== null ? [' ', halfWithin(all)] : [];
      key.replaceChildren(...keyOf(told));
      said.replaceChildren(...citedText(told.said), ...more);
      if (topic.rows === null) holes.fill(all, load);
    },
    where(view) {
      turnTo(where.root, 'where', 'Where am I?');
      where.show(view);
    },
    here(found) {
      turnTo(here.root, 'here', 'Here');
      // Each tap is another patch: its list starts at its top.
      scroll.scrollTop = 0;
      here.fill(found);
    },
  };
}
