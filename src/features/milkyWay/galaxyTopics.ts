/**
 * The Galaxy's drawer on a phone (#2333): one bottom sheet for everything written about the
 * Galaxy, with the row of topics (#2322) as its handle. At rest it is the row alone, over the
 * time bar. A tap on a topic opens it at half height: that kind stands out in the Galaxy
 * (`topicLight.ts`), and the drawer gives its key, what the pattern means and its list
 * (`drawerTopics.ts`). Pulled up, or by Expand, the list has most of the screen. Another tap on
 * the topic, a pull down or Escape closes it. Pulled up at rest, it opens on the topic last open. Opening a topic moves neither the camera nor the
 * time; a tap on a line goes there.
 *
 * A line is a pick, as its label in the Galaxy is (`galaxy:perseus`), but a nebula's, which
 * `nebulaMarkers.ts` opens from the Galaxy it holds.
 */

import type { BlackHole } from '../../data/blackHoles';
import type { LayerFactory } from '../../globe/layerHost';
import type { LayerLoad } from '../../state/activeLayers';
import type { GalaxyTopic } from '../../state/slices/galaxy';
import type { ViewState } from '../../state/viewState';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { dragSheet, type SheetPosition } from '../../ui/mobileSheet';
import type { FeatureContext } from '../feature';
import { blackHoleRows } from './blackHoleList';
import { DRAWER_TOPICS, halfWithin, KNOWN_HOLES, type DrawerTopic } from './drawerTopics';
import type { GalaxyInput } from './galaxyLayer';
import { rowButton, rowList } from './galaxyRows';
import { topicAt, type TopicShown } from './topicLight';
import './galaxyTopics.css';

/** Where the names of every kind at once do not fit: phones held upright. */
const PHONE = '(max-width: 600px)';

/** What the drawer shows: the topic, and the black holes as far as their file has come. */
export interface DrawerShown {
  readonly topic: TopicShown;
  readonly holes: readonly BlackHole[] | null;
  readonly load: LayerLoad | null;
  /** Ask for the black holes' file: only once their list is on screen. */
  readonly want?: () => void;
}

/** How tall an open drawer is, kept from one topic to the next, and whether it is on screen. */
export interface DrawerAt {
  open: Exclude<SheetPosition, 'map'>;
  shown: boolean;
}

function topicButton({ id, label, count }: DrawerTopic): HTMLButtonElement {
  return element(
    'button',
    { type: 'button', 'data-topic': id, 'aria-pressed': 'false' },
    label,
    ...(count === undefined ? [] : [' ', element('b', {}, String(count))]),
  );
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

/** The drawer's parts under the row. */
function drawerBody(close: () => void, resize: () => void, pickHole: (key: string) => void) {
  const title = element('h2', { 'aria-live': 'polite' });
  const size = element('button', { type: 'button', class: 'galaxy-drawer-size' });
  const shut = element(
    'button',
    { type: 'button', class: 'galaxy-drawer-close', 'aria-label': 'Close' },
    '×',
  );
  size.addEventListener('click', resize);
  shut.addEventListener('click', close);
  const key = element('ul', { class: 'galaxy-drawer-key' });
  const said = element('p', { class: 'galaxy-drawer-said' });
  const list = element('div', { class: 'galaxy-drawer-list galaxy-rows' });
  const holes = blackHoleRows(pickHole);
  const scroll = element('div', { class: 'galaxy-drawer-scroll' }, key, said, list);
  const root = element(
    'div',
    { class: 'galaxy-drawer-body', id: 'galaxy-drawer-body', hidden: '' },
    element('header', {}, title, size, shut),
    scroll,
  );
  let filled: GalaxyTopic | null = null;
  return {
    root,
    list,
    size,
    /** The topic's words and list; the black holes' as far as their file has come. */
    fill(topic: DrawerTopic, { holes: all, load, want }: DrawerShown): void {
      if (topic.rows === null && all === null) want?.();
      if (filled !== topic.id) {
        filled = topic.id;
        title.textContent = topic.label;
        key.replaceChildren(...keyOf(topic));
        list.replaceChildren(
          ...(topic.rows === null
            ? [
                element('h3', {}, 'Best known'),
                rowList(KNOWN_HOLES.map(rowButton)),
                element('h3', {}, 'All of them'),
                holes.orders,
                holes.body,
              ]
            : topic
                .rows()
                .flatMap(({ heading, rows }) => [
                  element('h3', {}, heading),
                  rowList(rows.map(rowButton)),
                ])),
        );
        scroll.scrollTop = 0;
      }
      const more = topic.rows === null && all !== null ? [' ', halfWithin(all)] : [];
      said.replaceChildren(...citedText(topic.said), ...more);
      if (topic.rows === null) holes.fill(all, load);
    },
  };
}

/** The heights the drawer stops at, px: the row alone, half the screen, and most of it. */
function stops(root: HTMLElement, row: HTMLElement): Record<SheetPosition, number> {
  const map = row.getBoundingClientRect().height;
  const room = Number.parseFloat(getComputedStyle(root).maxHeight) || Infinity;
  const full = Math.max(map, Math.min(window.innerHeight * 0.85, room));
  return { map, half: Math.max(map, Math.min(window.innerHeight * 0.48, full)), full };
}

/** Bring a topic's button into the row's view, where the row is wider than the screen. */
function keepInView(row: HTMLElement, button: HTMLElement | undefined): void {
  if (button === undefined) return;
  const left = button.offsetLeft - 8;
  const right = button.offsetLeft + button.offsetWidth + 8;
  if (left < row.scrollLeft) row.scrollLeft = left;
  else if (right > row.scrollLeft + row.clientWidth) row.scrollLeft = right - row.clientWidth;
}

/** The row of topics, the drawer's handle: a tap opens one, or closes the one open. */
function topicRow(shown: () => TopicShown | null, choose: (topic: GalaxyTopic | null) => void) {
  const buttons = DRAWER_TOPICS.map((topic) => {
    const button = topicButton(topic);
    button.addEventListener('click', () => {
      choose(shown() === topic.id ? null : topic.id);
    });
    return button;
  });
  const root = element(
    'div',
    { class: 'galaxy-topic-row', role: 'group', 'aria-label': 'What to see in the Galaxy' },
    ...buttons,
  );
  return {
    root,
    /** Mark the one open, and bring it into view. */
    mark(now: TopicShown | null): void {
      for (const button of buttons) {
        const open = String(button.dataset['topic'] === now);
        button.setAttribute('aria-pressed', open);
        button.setAttribute('aria-expanded', open);
      }
      keepInView(
        root,
        buttons.find((button) => button.dataset['topic'] === now),
      );
    },
  };
}

/** Pull the drawer by its row, close it with Escape, and tell the layout how tall it stands. */
function handled(
  root: HTMLElement,
  row: HTMLElement,
  at: { open: () => boolean; height: () => SheetPosition; close: () => void },
  settle: (where: SheetPosition) => void,
): void {
  dragSheet({
    root,
    handle: row,
    heights: () => stops(root, row),
    position: at.height,
    settle,
    late: true,
  });
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !at.open()) return;
    event.stopPropagation();
    at.close();
  });
  // The Galaxy is framed in what the open drawer leaves free (`shell/layout.ts`).
  new ResizeObserver(() => {
    root.dispatchEvent(new Event('science-resize', { bubbles: true }));
  }).observe(root);
}

/** The drawer, made with what picks a topic and a black hole; null takes it away. */
export function galaxyDrawer(
  choose: (topic: GalaxyTopic | null) => void,
  pickHole: (key: string) => void,
  height: DrawerAt = { open: 'half', shown: false },
): LayerFactory<DrawerShown | null> {
  return (host) => {
    let input: DrawerShown | null = null;
    let shown: TopicShown | null = null;
    let last: GalaxyTopic = 'black-holes';
    const open = (): boolean => shown !== null && shown !== 'rest';
    const close = (): void => {
      choose(null);
    };
    const row = topicRow(() => shown, choose);
    const body = drawerBody(
      close,
      () => {
        settle(height.open === 'full' ? 'half' : 'full');
      },
      pickHole,
    );
    const root = element(
      'section',
      { class: 'galaxy-drawer', 'aria-label': 'The Galaxy', hidden: '' },
      row.root,
      body.root,
    );
    host.container.append(root);
    host.pickable(body.list);

    function settle(where: SheetPosition): void {
      root.style.removeProperty('height');
      delete root.dataset['sheet'];
      if (where === 'map') {
        if (open()) close();
        return;
      }
      height.open = where;
      if (open()) show();
      else choose(last);
    }
    /** The drawer at its height, with the open topic's words. */
    function show(): void {
      const topic = DRAWER_TOPICS.find(({ id }) => id === shown);
      root.dataset['position'] = topic === undefined ? 'map' : height.open;
      body.root.hidden = topic === undefined;
      body.size.textContent = height.open === 'full' ? 'Half view' : 'Expand';
      row.mark(shown);
      if (topic === undefined || input === null) return;
      last = topic.id;
      body.fill(topic, input);
    }
    /** Shown while the Galaxy is seen as a whole: laid out again only when the topic changes. */
    function place(): void {
      const now = topicAt(input?.topic, host.camera.position.length());
      if (now === shown) return;
      shown = now;
      root.hidden = now === null;
      height.shown = now !== null;
      // What else stands there makes room by it: the way beyond, and the zoom rail.
      if (now === null) delete host.container.dataset['topics'];
      else host.container.dataset['topics'] = now;
      show();
    }
    host.afterRender(place);
    handled(root, row.root, { open, height: () => (open() ? height.open : 'map'), close }, settle);
    return {
      update(next) {
        const fresh = next?.topic !== input?.topic;
        input = next;
        place();
        // The same topic with more to say: its file came, or its height changed.
        if (!fresh) show();
        host.requestRender();
      },
    };
  };
}

/** What the phone's drawer is told of the black holes: those loaded, and how the file stands. */
export type HolesListed = Omit<DrawerShown, 'topic'>;

/**
 * The drawer, on phones alone: what the Galaxy shows, with the topic open added to it. There is
 * none on a visit to one of its parts, in deep time, or before the Galaxy had formed.
 */
export function topicsOnPhones(
  context: FeatureContext<'cards'>,
  pickHole: (key: string) => void,
  listed: () => HolesListed,
): {
  readonly show: <Space extends GalaxyInput>(
    state: ViewState,
    space: Space | null,
  ) => (Space & { readonly topic: TopicShown | null }) | null;
  /** Open the black holes' whole list in the drawer: false where there is no drawer to open. */
  readonly browse: () => boolean;
  /** The black holes' file has come, or failed. */
  readonly refill: () => void;
} {
  const phone = window.matchMedia(PHONE);
  phone.addEventListener('change', () => {
    context.refresh();
  });
  const height: DrawerAt = { open: 'half', shown: false };
  const drawer = context.globe.addLayer(
    galaxyDrawer(
      (topic) => {
        context.change((state) => ({ ...state, topic }));
      },
      pickHole,
      height,
    ),
  );
  let topic: TopicShown | null = null;
  const tell = (): void => {
    drawer.update(topic === null ? null : { topic, ...listed() });
  };
  return {
    show(state, space) {
      const whole = space?.nebulae === true && state.close === null && (space.formed ?? 1) >= 0.9;
      topic = phone.matches && whole ? (state.topic ?? 'rest') : null;
      tell();
      return space && { ...space, topic };
    },
    browse() {
      if (!height.shown) return false;
      height.open = 'full';
      context.change((state) => ({ ...state, topic: 'black-holes' }));
      tell();
      return true;
    },
    refill: tell,
  };
}
