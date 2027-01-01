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
import type { ColourBy, GalaxyTopic, StarKind } from '../../state/slices/galaxy';
import { scaleOf } from '../../state/viewScale';
import { withLayer, type ViewState } from '../../state/viewState';
import { element } from '../../ui/dom';
import { dragSheet, type SheetPosition } from '../../ui/mobileSheet';
import type { FeatureContext } from '../feature';
import { drawerBody } from './drawerBody';
import { DRAWER_TOPICS } from './drawerTopics';
import type { GalaxyInput } from './galaxyLayer';
import type { GalaxyView } from './galaxyPanel';
import type { HereShown } from './galaxyHere';
import type { ChartStars } from './starFile';
import { topicAt, WHOLE_TO, type TopicShown } from './topicLight';
import { nearbyTopic, NONE, topicRow, type RowMarked } from './topicRow';
import './galaxyTopics.css';

/** Where the names of every kind at once do not fit: phones held upright. */
const PHONE = '(max-width: 600px)';

/** What the drawer shows: the topic, and the black holes as far as their file has come. */
export interface DrawerShown {
  /** Null when today’s topics are unavailable, leaving only the map. */
  readonly topic: TopicShown | null;
  readonly holes: readonly BlackHole[] | null;
  readonly load: LayerLoad | null;
  /** Ask for the black holes' file: only once their list is on screen. */
  readonly want?: () => void;
  /** What the colours say (#2339): the Stars topic has the switch. Absent, their starlight. */
  readonly colourBy?: ColourBy;
  /** The Stars topic's chart (#2341): its stars as far as their file has come, and the kind lit. */
  readonly stars?: ChartStars;
  readonly lit?: StarKind | null;
  /**
   * "Where am I?", the map: its `view` while it is open, and whether the camera is `inside` the
   * Galaxy, where the map has its own button.
   */
  readonly where?: { readonly inside: boolean; readonly view: GalaxyView | null } | null;
  /** What a tap on the Galaxy found (#2334): listed while no topic is open. */
  readonly here?: HereShown | null;
}

/** How tall an open drawer is, kept from one topic to the next, and whether it is on screen. */
export interface DrawerAt {
  open: Exclude<SheetPosition, 'map'>;
  shown: boolean;
}

/** The heights the drawer stops at, px: the row alone, half the screen, and most of it. */
function stops(root: HTMLElement, row: HTMLElement): Record<SheetPosition, number> {
  const map = row.getBoundingClientRect().height;
  const room = Number.parseFloat(getComputedStyle(root).maxHeight) || Infinity;
  const full = Math.max(map, Math.min(window.innerHeight * 0.85, room));
  return { map, half: Math.max(map, Math.min(window.innerHeight * 0.48, full)), full };
}

/** Pull the drawer by its row or heading, close it with Escape, and tell the layout how tall it stands. */
function handled(
  root: HTMLElement,
  row: HTMLElement,
  header: HTMLElement,
  at: { open: () => boolean; height: () => SheetPosition; close: () => void },
  settle: (where: SheetPosition) => void,
): void {
  header.prepend(element('span', { class: 'sheet-grip', 'aria-hidden': 'true' }));
  const heights = () => stops(root, row);
  for (const handle of [row, header]) {
    dragSheet({ root, handle, heights, position: at.height, settle, late: true });
  }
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

/** What the drawer's buttons do. */
export interface DrawerDoes {
  readonly choose: (topic: GalaxyTopic | null) => void;
  readonly pickHole: (key: string) => void;
  readonly pickArm: (arm: string | null) => void;
  /** Open or shut the map. */
  readonly map: (open: boolean) => void;
}

/** The open body's words: what a tap found, the map, or a topic's list, whose id it gives. */
function filled(
  body: ReturnType<typeof drawerBody>,
  at: RowMarked,
  input: DrawerShown | null,
): GalaxyTopic | null {
  const found = input?.here?.found;
  if (at.here && found !== undefined) body.here(found);
  else if (at.where && input?.where?.view) body.where(input.where.view);
  else {
    const topic = DRAWER_TOPICS.find(({ id }) => id === at.topic);
    if (topic === undefined || input === null) return null;
    body.fill(topic, input, at.stars);
    return topic.id;
  }
  return null;
}

/** The drawer, made with what its buttons do; null takes it away. */
export function galaxyDrawer(
  does: DrawerDoes,
  height: DrawerAt = { open: 'half', shown: false },
): LayerFactory<DrawerShown | null> {
  return (host) => {
    let input: DrawerShown | null = null;
    let at = NONE;
    let last: GalaxyTopic = 'black-holes';
    let lastNearby: GalaxyTopic | null = null;
    const open = (): boolean => at.where || at.here || (at.topic !== null && at.topic !== 'rest');
    const position = (): SheetPosition => (open() ? height.open : 'map');
    const close = (): void => {
      if (at.here) input?.here?.close();
      else if (at.where) does.map(false);
      else does.choose(null);
    };
    const row = topicRow(() => at, does);
    const body = drawerBody({
      close,
      resize: () => {
        settle(height.open === 'full' ? 'half' : 'full');
      },
      ...does,
    });
    const root = element(
      'section',
      { class: 'galaxy-drawer', 'aria-label': 'The Galaxy', hidden: '' },
      row.root,
      body.root,
    );
    host.container.append(root);
    host.pickable(body.picks);

    function settle(where: SheetPosition): void {
      root.style.removeProperty('height');
      delete root.dataset['sheet'];
      if (where === 'map') {
        if (open()) close();
        return;
      }
      height.open = where;
      if (open()) show();
      else if (at.stars && lastNearby !== null) does.choose(lastNearby);
      else if (at.inside) does.map(true);
      else does.choose(last);
    }
    /** The drawer at its height, with the open topic's words or the map. */
    function show(): void {
      root.dataset['position'] = position();
      body.root.hidden = !open();
      body.size.textContent = height.open === 'full' ? 'Half view' : 'Expand';
      row.mark(at);
      const topic = filled(body, at, input);
      if (at.stars && open()) lastNearby = topic;
      else if (topic !== null) last = topic;
    }
    /**
     * Lay out the row again when a flight changes the topics available here.
     */
    function place(): void {
      const now = placed(input, host.camera.position.length());
      if (!(Object.keys(now) as (keyof RowMarked)[]).some((key) => now[key] !== at[key])) return;
      at = now;
      root.hidden = now === NONE;
      height.shown = now.topic !== null || now.stars;
      makeRoom(host.container, now);
      show();
    }
    host.afterRender(place);
    handled(root, row.root, body.header, { open, height: position, close }, settle);
    return {
      update(next) {
        const fresh = next?.topic !== input?.topic;
        input = next;
        place();
        // The same topic with more to say: its file came, its height changed, or the map did.
        if (!fresh) show();
        host.requestRender();
      },
    };
  };
}

/** What else stands there makes room by what is open: the way beyond, and the zoom rail. */
function makeRoom(container: HTMLElement, now: RowMarked): void {
  if (now === NONE) delete container.dataset['topics'];
  else
    container.dataset['topics'] = now.here ? 'here' : now.where ? 'where' : (now.topic ?? 'rest');
}

/** What the row shows with the camera `distance` from Earth; `NONE` where there is no drawer. */
function placed(input: DrawerShown | null, distance: number): RowMarked {
  const topic = topicAt(input?.topic, distance);
  const where = input?.where;
  const inside = topic === null && where?.inside === true;
  if (topic === null && !inside) return NONE;
  // What a tap found takes the map's place, as a topic does.
  const here = topic === 'rest' && (input?.here ?? null) !== null;
  const map = !here && (inside || topic === 'rest') && (where?.view ?? null) !== null;
  return amongStars({ topic, inside, where: map, here, stars: false }, input);
}

/**
 * Among today’s stars the reader can identify rings, visit planetary systems and open the chart.
 * A visit to a part of the Galaxy or a view in deep time has only the map.
 */
function amongStars(at: RowMarked, input: DrawerShown | null): RowMarked {
  const asked = input?.topic ?? null;
  if (!at.inside || asked === null) return at;
  return nearbyTopic(asked)
    ? { ...at, topic: asked, where: false, stars: true }
    : { ...at, stars: true };
}

/** What the phone's drawer is told of the black holes: those loaded, and how the file stands. */
export type HolesListed = Pick<DrawerShown, 'holes' | 'load' | 'want' | 'here' | 'stars'>;

/** Whether the camera is in the Galaxy, past the Solar System and not yet beyond the whole. */
export function insideGalaxy(state: ViewState): boolean {
  return (
    state.mode === 'globe' &&
    state.view === 'free' &&
    state.focus === 'earth' &&
    state.on === null &&
    state.close === null &&
    state.centre === null &&
    state.camera.distance <= WHOLE_TO &&
    scaleOf(state, 1) === 'galaxy'
  );
}

/** What a phone's drawer shows of the Galaxy drawn; null for no drawer. */
function onPhone(
  state: ViewState,
  space: GalaxyInput,
  map: GalaxyView | null,
): Pick<DrawerShown, 'topic' | 'where' | 'colourBy' | 'lit'> | null {
  if ((space.formed ?? 1) < 0.9) return null;
  const whole = space.nebulae === true && state.close === null;
  const topic = whole ? (state.topic ?? 'rest') : null;
  // On a visit to one of its parts the way back has the foot of the screen: the map is there
  // only once asked for, as an arm's card does.
  const asked = state.galactic === null || map !== null;
  const inside = asked && insideGalaxy(state);
  if (topic === null && !inside) return null;
  return { topic, where: { inside, view: map }, colourBy: state.colourBy, lit: state.lit };
}

/** The Galaxy with its black holes named and listed. */
export const listingHoles = (state: ViewState): ViewState => ({ ...state, topic: 'black-holes' });

/**
 * The drawer, on phones alone: what the Galaxy shows, with the topic open added to it. Its topics
 * depend on how far out the camera is. In deep time only the map remains.
 */
export function topicsOnPhones(
  context: FeatureContext<'cards'>,
  does: Pick<DrawerDoes, 'pickHole' | 'pickArm'>,
  listed: () => HolesListed,
): {
  /** Whether this is a phone, where the drawer has what the side panel has on a wide screen. */
  readonly phone: () => boolean;
  /** `map` is the Galaxy face on as its layer shows it; null with the layer off. */
  readonly show: <Space extends GalaxyInput>(
    state: ViewState,
    space: Space | null,
    map: GalaxyView | null,
  ) => (Space & { readonly topic: TopicShown | null }) | null;
  /** Open the black holes' whole list in the drawer: false where there is none yet to open. */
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
      {
        ...does,
        // A topic takes the map's place, and the map a topic's.
        choose(topic) {
          context.change((state) => ({
            ...state,
            topic,
            layers: topic === null ? state.layers : withLayer(state.layers, 'milkyWay', false),
          }));
        },
        map(open) {
          context.change((state) => ({
            ...state,
            topic: open ? null : state.topic,
            layers: withLayer(state.layers, 'milkyWay', open),
          }));
        },
      },
      height,
    ),
  );
  let shown: ReturnType<typeof onPhone> = null;
  const tell = (): void => {
    drawer.update(shown === null ? null : { ...shown, ...listed() });
  };
  return {
    phone: () => phone.matches,
    show(state, space, map) {
      // A wide screen has the same topic in force, with its side panel for the drawer (#2343).
      const seen = space === null ? null : onPhone(state, space, map);
      shown = phone.matches && state.outflow === null ? seen : null;
      tell();
      // A wind drawn on the Galaxy has it to itself: only the Sun and the centre are named.
      if (state.outflow !== null) return space && { ...space, topic: 'rest' };
      return space && { ...space, topic: seen?.topic ?? null };
    },
    browse() {
      if (!phone.matches) return false;
      height.open = 'full';
      if (!height.shown) return false;
      context.change(listingHoles);
      tell();
      return true;
    },
    refill: tell,
  };
}
