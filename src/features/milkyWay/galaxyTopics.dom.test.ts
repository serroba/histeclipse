// @vitest-environment happy-dom
import { PerspectiveCamera } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';

import data from '../../../public/data/black-holes.json' with { type: 'json' };
import type { BlackHole } from '../../data/blackHoles';
import { systems } from '../../data/planetarySystems';
import type { LayerHost } from '../../globe/layerHost';
import type { GalaxyTopic } from '../../state/slices/galaxy';
import { defaultViewState, MILKY_WAY_DISTANCE, type ViewState } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import { nebulae } from '../nebulae';
import { KNOWN_SYSTEMS } from './drawerTopics';
import {
  galaxyDrawer,
  topicsOnPhones,
  type DrawerAt,
  type DrawerDoes,
  type DrawerShown,
} from './galaxyTopics';

const outside = defaultViewState(new Date('2026-12-26T00:00:00Z'));
const holes = data.holes as readonly BlackHole[];
const shows = (topic: DrawerShown['topic'], all: DrawerShown['holes'] = null): DrawerShown => ({
  topic,
  holes: all,
  load: null,
});

/** What the drawer's buttons do, each a spy unless given. */
const does = (given: Partial<DrawerDoes> = {}): DrawerDoes => ({
  choose: vi.fn(),
  pickHole: vi.fn(),
  pickArm: vi.fn(),
  map: vi.fn(),
  ...given,
});

function globe() {
  const container = document.createElement('div');
  document.body.replaceChildren(container);
  const camera = new PerspectiveCamera();
  camera.position.z = MILKY_WAY_DISTANCE;
  const hooks: (() => void)[] = [];
  const host = {
    container,
    camera,
    pickable: vi.fn(),
    requestRender: vi.fn(),
    afterRender: (hook: () => void) => hooks.push(hook),
  } as unknown as LayerHost;
  const root = () => container.querySelector<HTMLElement>('.galaxy-drawer');
  const body = () => container.querySelector<HTMLElement>('.galaxy-drawer-body');
  const topic = (label: string) =>
    [...container.querySelectorAll<HTMLButtonElement>('.galaxy-topic-row button')].find((button) =>
      button.textContent.startsWith(label),
    );
  const lines = () => [
    ...container.querySelectorAll<HTMLButtonElement>('.galaxy-drawer-list li button'),
  ];
  return {
    host,
    container,
    root,
    body,
    topic,
    lines,
    from(distance: number) {
      camera.position.z = distance;
      for (const hook of hooks) hook();
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

const named = (line: HTMLElement) => line.querySelector('strong')?.textContent;

describe('the Galaxy’s drawer (#2333)', () => {
  it('is the row of topics at rest, and opens the one tapped at half height', () => {
    const { host, container, root, body, topic, lines } = globe();
    const choose = vi.fn<(topic: GalaxyTopic | null) => void>();
    const drawer = galaxyDrawer(does({ choose }))(host);
    expect(root()?.hidden).toBe(true);
    drawer.update(shows('rest'));
    expect(root()?.hidden).toBe(false);
    expect(root()?.dataset['position']).toBe('map');
    expect(body()?.hidden).toBe(true);
    expect(container.dataset['topics']).toBe('rest');
    expect(
      [...container.querySelectorAll('.galaxy-topic-row button')].map((each) => each.textContent),
    ).toEqual([
      'Black holes 82',
      'Nebulae 4',
      'Arms 7',
      'Planetary systems',
      'Stars',
      'Where am I?',
    ]);

    topic('Nebulae')?.click();
    expect(choose).toHaveBeenLastCalledWith('nebulae');
    drawer.update(shows('nebulae'));
    expect(root()?.dataset['position']).toBe('half');
    expect(topic('Nebulae')?.getAttribute('aria-pressed')).toBe('true');
    // Announced, with its key and what the pattern means.
    expect(body()?.querySelector('h2[aria-live="polite"]')?.textContent).toBe('Nebulae');
    expect(body()?.querySelector('.galaxy-drawer-key')?.textContent).toContain('gas and dust');
    expect(body()?.querySelector('.galaxy-drawer-said')?.textContent).toContain(
      'within 7,600 light-years',
    );
    // The nearest first: all those in the Galaxy, since SN 1987A is in another.
    expect(lines().map(named)).toEqual([
      'HH 47',
      'Lagoon Nebula',
      'Pillars of Creation',
      'Carina Nebula',
    ]);
    expect(
      lines()
        .map((line) => line.dataset['nebula'])
        .sort(),
    ).toEqual(nebulae.flatMap(({ id }) => (id === 'sn1987a' ? [] : [id])).sort());
    // Another tap closes it, and so do its own button and Escape.
    topic('Nebulae')?.click();
    expect(choose).toHaveBeenLastCalledWith(null);
    choose.mockClear();
    body()?.querySelector<HTMLButtonElement>('.galaxy-drawer-close')?.click();
    lines()[0]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(choose.mock.calls).toEqual([[null], [null]]);
  });

  it('grows to the whole list and back, and keeps its height for the next topic', () => {
    const { host, root, body } = globe();
    const at: DrawerAt = { open: 'half', shown: false };
    const drawer = galaxyDrawer(does(), at)(host);
    drawer.update(shows('arms'));
    const size = body()?.querySelector<HTMLButtonElement>('.galaxy-drawer-size');
    expect(size?.textContent).toBe('Expand');
    size?.click();
    expect(root()?.dataset['position']).toBe('full');
    expect(size?.textContent).toBe('Half view');
    drawer.update(shows('planets'));
    expect(root()?.dataset['position']).toBe('full');
    size?.click();
    expect(root()?.dataset['position']).toBe('half');
    expect(at).toEqual({ open: 'half', shown: true });
  });

  it('leads to each arm, black hole and system by its pick', () => {
    const { host, lines } = globe();
    const pickHole = vi.fn();
    const drawer = galaxyDrawer(does({ pickHole }))(host);
    const picks = () => lines().map((line) => line.dataset['pick']);
    // The best known are there before the file of them all is.
    // Their file is asked for only once their list is on screen.
    const want = vi.fn();
    drawer.update({ ...shows('arms'), want });
    expect(want).not.toHaveBeenCalled();
    drawer.update({ ...shows('black-holes'), want });
    expect(want).toHaveBeenCalledOnce();
    // The stream and winds precede the best known, even while the census loads.
    expect(picks()).toEqual([
      'galaxy:gas-stream',
      'galaxy:winds',
      'galaxy:centre',
      'galaxy:gaia-bh1',
      'galaxy:cygnus-x1',
    ]);
    expect(document.querySelector('.galaxy-drawer-list')?.textContent).toContain('Loading…');
    drawer.update(shows('black-holes', holes));
    expect(lines()).toHaveLength(2 + 3 + 83);
    expect(named(lines()[0] as HTMLElement)).toBe('Watch a black hole feed');
    expect(document.querySelector('.galaxy-drawer-said')?.textContent).toMatch(
      /Half of those a star left are within [\d,]+ light-years of the Sun\./,
    );
    expect(named(lines()[5] as HTMLElement)).toBe('Gaia BH27');
    lines()[5]?.click();
    expect(pickHole).toHaveBeenCalledWith('gaia-bh27');

    drawer.update(shows('arms'));
    expect(picks()).toHaveLength(7);
    expect(picks()[0]).toBe('galaxy:local');
    drawer.update(shows('planets'));
    expect(picks()[0]).toBe('galaxy:nearby');
    // Each of the systems named is on the record, with its planets; then every one, nearest first.
    for (const { hip } of KNOWN_SYSTEMS) {
      expect(picks().slice(1, 5)).toContain(`galaxy:system-${String(hip)}`);
      expect(systems.find((system) => system.hip === hip)?.planets.length).toBeGreaterThan(0);
    }
    expect(lines()).toHaveLength(1 + KNOWN_SYSTEMS.length + systems.length);
    expect(picks()[5]).toBe('galaxy:system-70890');
  });

  it('has the switch for what the colours say in Stars, its key and its words by the choice (#2339)', () => {
    const { host, body, lines } = globe();
    const drawer = galaxyDrawer(does())(host);
    const colours = () => body()?.querySelector<HTMLElement>('.star-colours');
    const pressed = () => colours()?.querySelector('[aria-pressed="true"]')?.textContent;
    const key = () =>
      [...(body()?.querySelectorAll('.galaxy-drawer-key li') ?? [])].map(
        (line) => line.textContent,
      );
    drawer.update(shows('stars'));
    expect(colours()?.hidden).toBe(false);
    expect(pressed()).toBe('True colours');
    expect(key()).toHaveLength(4);
    // The same topic, told by the other choice: two lines of key, the list as it was.
    drawer.update({ ...shows('stars'), colourBy: 'known' });
    expect(pressed()).toBe('How we know it');
    expect(key()).toEqual([
      'Seen: stars measured one by one',
      'Modelled: placed by measured shapes',
    ]);
    expect(body()?.querySelector('.galaxy-drawer-said')?.textContent).toContain(
      'In grey, the model',
    );
    expect(lines().map((line) => line.dataset['pick'])).toEqual([
      'galaxy:sun',
      'galaxy:nearby',
      'galaxy:flare',
    ]);
    // Another topic has no switch, and its own key whatever the choice.
    drawer.update({ ...shows('arms'), colourBy: 'known' });
    expect(colours()?.hidden).toBe(true);
    expect(key()).toHaveLength(1);
  });

  it('has Stars as a topic, and whom to credit at the foot of each', () => {
    const { host, body, lines } = globe();
    const drawer = galaxyDrawer(does())(host);
    drawer.update(shows('stars'));
    expect(body()?.querySelector('h2')?.textContent).toBe('Stars');
    expect(body()?.querySelector('.galaxy-drawer-said')?.textContent).toContain('is a model');
    expect(lines().map((line) => line.dataset['pick'])).toEqual([
      'galaxy:sun',
      'galaxy:nearby',
      'galaxy:flare',
    ]);
    const foot = () => body()?.querySelector('.galaxy-drawer-sources');
    expect(foot()?.querySelector('a')?.textContent).toBe('Hipparcos');
    for (const topic of ['black-holes', 'nebulae', 'arms', 'planets'] as const) {
      drawer.update(shows(topic));
      expect(foot()?.textContent.length).toBeGreaterThan(20);
    }
    expect(foot()?.textContent).toContain('NASA Exoplanet Archive');
  });

  it('is “Where am I?” inside the Galaxy: the map, opened and shut by its one button', () => {
    const at = globe();
    const { host, container, root, body, topic } = at;
    const map = vi.fn<(open: boolean) => void>();
    const pickArm = vi.fn();
    const drawer = galaxyDrawer(does({ map, pickArm }))(host);
    const view = { picked: null, visiting: 'earth', past: null };
    const inside = (open: boolean, past: typeof view.past | { ma: number; when: string } = null) =>
      ({
        ...shows(null),
        where: { inside: true, view: open ? { ...view, past } : null },
      }) as DrawerShown;
    // In among the stars: no topics, the one question.
    at.from(1e12);
    drawer.update(inside(false));
    expect(root()?.hidden).toBe(false);
    expect(root()?.dataset['position']).toBe('map');
    expect(container.dataset['topics']).toBe('rest');
    expect(topic('Arms')?.hidden).toBe(true);
    expect(topic('Where am I?')?.hidden).toBe(false);
    topic('Where am I?')?.click();
    expect(map).toHaveBeenLastCalledWith(true);

    drawer.update(inside(true));
    expect(root()?.dataset['position']).toBe('half');
    expect(container.dataset['topics']).toBe('where');
    expect(body()?.querySelector('h2')?.textContent).toBe('Where am I?');
    expect(body()?.querySelector('.galaxy-drawer-where')?.hasAttribute('hidden')).toBe(false);
    expect(body()?.querySelector('.galaxy-map')).not.toBeNull();
    expect(body()?.querySelector('.galaxy-said')?.textContent).toContain('Sun');
    expect(body()?.querySelector('[data-pick="galaxy:nearby"]')).not.toBeNull();
    // An arm by name, as in the side panel.
    const menu = body()?.querySelector<HTMLSelectElement>('select.galaxy-pick');
    if (!(menu instanceof HTMLSelectElement)) throw new Error('no menu');
    menu.value = 'perseus';
    menu.dispatchEvent(new Event('change'));
    expect(pickArm).toHaveBeenCalledWith('perseus');
    // ...or by a tap on it in the map.
    body()
      ?.querySelector('.galaxy-arm[data-arm="outer"]')
      ?.dispatchEvent(new Event('click', { bubbles: true }));
    expect(pickArm).toHaveBeenLastCalledWith('outer');
    // In deep time, where the Sun was then.
    drawer.update(inside(true, { ma: 100, when: '100 million years ago' }));
    expect(body()?.querySelector('.galaxy-drawer-where')?.classList.contains('is-past')).toBe(true);
    // Its button, × and Escape shut it.
    topic('Where am I?')?.click();
    body()?.querySelector<HTMLButtonElement>('.galaxy-drawer-close')?.click();
    expect(map.mock.calls.slice(-2)).toEqual([[false], [false]]);
    // Nothing to ask where the Galaxy is not drawn.
    drawer.update(null);
    expect(root()?.hidden).toBe(true);
  });

  it('has Stars beside “Where am I?” among the measured stars, for their chart (#2341)', () => {
    const at = globe();
    const { host, container, root, body, topic } = at;
    const choose = vi.fn();
    const map = vi.fn();
    const want = vi.fn();
    const drawer = galaxyDrawer(does({ choose, map }))(host);
    const among = (asked: DrawerShown['topic'], lit: DrawerShown['lit'] = null): DrawerShown => ({
      ...shows(asked),
      where: { inside: true, view: null },
      stars: { stars: null, want },
      lit,
    });
    at.from(1e12);
    // The nearby topics are available without opening the map.
    drawer.update(among('rest'));
    expect(root()?.dataset['position']).toBe('map');
    expect(topic('Stars')?.hidden).toBe(false);
    expect(topic('Stars')?.getAttribute('aria-pressed')).toBe('false');
    expect(topic('Arms')?.hidden).toBe(true);
    expect(topic('Where am I?')?.hidden).toBe(false);
    topic('Stars')?.click();
    expect(choose).toHaveBeenLastCalledWith('stars');
    // The dark discs in a thick ring are black holes. The thin orbit opens a separate catalogue.
    topic('Map key')?.click();
    expect(choose).toHaveBeenLastCalledWith('black-holes');
    drawer.update(among('black-holes'));
    const key = () => body()?.querySelector('.galaxy-drawer-key')?.textContent;
    expect(key()).toContain('Band alone · Quiet black hole');
    expect(key()).toContain('Star touching the band · Black hole feeding on its star');
    expect(key()).toContain('Thin gold ring · Our Sun');
    expect(key()).toContain('Blue is hotter than orange');
    topic('Planetary systems')?.click();
    expect(choose).toHaveBeenLastCalledWith('planets');
    drawer.update(among('planets'));
    expect(topic('Planetary systems')?.getAttribute('aria-expanded')).toBe('true');
    expect(key()).toContain('Choose a marked star');
    expect(body()?.textContent).toContain('NASA flags 29 planet reports as disputed.');
    expect(at.lines()).toHaveLength(systems.length + KNOWN_SYSTEMS.length);
    expect(named(at.lines()[0] as HTMLElement)).toBe('Proxima Centauri');
    // Flying out with the list open restores the shortcut and the full topic row.
    at.from(MILKY_WAY_DISTANCE);
    expect(named(at.lines()[0] as HTMLElement)).toBe('Nearby systems');
    expect(topic('Black holes')?.textContent).toBe('Black holes 82');
    at.from(1e12);
    expect(at.lines()).toHaveLength(systems.length + KNOWN_SYSTEMS.length);
    // Another topic left open out in the whole Galaxy opens nothing in here.
    drawer.update(among('arms'));
    expect(root()?.dataset['position']).toBe('map');
    expect(topic('Arms')?.hidden).toBe(true);
    // Stars open: its chart, with the kind lit pressed, and the file asked for.
    drawer.update(among('stars', 'red-dwarfs'));
    expect(root()?.dataset['position']).toBe('half');
    expect(container.dataset['topics']).toBe('stars');
    expect(body()?.querySelector('h2')?.textContent).toBe('Stars');
    expect(topic('Stars')?.getAttribute('aria-pressed')).toBe('true');
    expect(topic('Where am I?')?.getAttribute('aria-pressed')).toBe('false');
    expect(body()?.querySelector('.star-chart')?.hasAttribute('hidden')).toBe(false);
    expect(body()?.querySelector('.star-chart [aria-pressed="true"]')?.textContent).toBe(
      'Red dwarfs',
    );
    expect(want).toHaveBeenCalled();
    // Its own button shuts it, and the question takes its place.
    topic('Stars')?.click();
    expect(choose).toHaveBeenLastCalledWith(null);
    topic('Where am I?')?.click();
    expect(map).toHaveBeenLastCalledWith(true);
    // On a visit to a part of the Galaxy, or in deep time, there are no topics: nor Stars.
    drawer.update({ ...among(null) });
    expect(topic('Stars')?.hidden).toBe(true);
    expect(topic('Planetary systems')?.hidden).toBe(true);
    expect(topic('Black holes')?.hidden).toBe(true);
    expect(root()?.dataset['position']).toBe('map');
  });

  it('shows the map over the whole Galaxy too, in a topic’s place, until one is picked', () => {
    const { host, root, body, topic } = globe();
    const map = vi.fn<(open: boolean) => void>();
    const drawer = galaxyDrawer(does({ map }))(host);
    const view = { picked: 'perseus', visiting: 'earth', past: null };
    drawer.update({ ...shows('rest'), where: { inside: false, view } });
    expect(root()?.dataset['position']).toBe('half');
    expect(body()?.querySelector('h2')?.textContent).toBe('Where am I?');
    expect(topic('Arms')?.hidden).toBe(false);
    expect(topic('Where am I?')?.hidden).toBe(true);
    expect(body()?.querySelector('.galaxy-said')?.textContent).toContain('Perseus');
    // A topic open has the drawer, whatever the map's layer says.
    drawer.update({ ...shows('arms'), where: { inside: false, view } });
    expect(body()?.querySelector('h2')?.textContent).toBe('Arms');
    expect(body()?.querySelector('.galaxy-drawer-where')?.hasAttribute('hidden')).toBe(true);
  });

  it('is pulled by its row: up to open and to the whole list, down to shut', () => {
    const { host, root, container } = globe();
    const choose = vi.fn<(topic: GalaxyTopic | null) => void>();
    const drawer = galaxyDrawer(does({ choose }))(host);
    drawer.update(shows('rest'));
    const found = container.querySelector<HTMLElement>('.galaxy-topic-row');
    const sheet = root();
    if (found === null || sheet === null) throw new Error('no drawer');
    const row = found;
    row.setPointerCapture = vi.fn();
    vi.spyOn(row, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 340, 40));
    const tall = vi.spyOn(sheet, 'getBoundingClientRect');
    tall.mockReturnValue(new DOMRect(0, 0, 340, 40));
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true });
    let t = 0;
    function pull(from: number, to: number): void {
      for (const [type, y] of [
        ['pointerdown', from],
        ['pointermove', (from + to) / 2],
        ['pointermove', to],
        ['pointerup', to],
      ] as const) {
        const event = new PointerEvent(type, { clientY: y, isPrimary: true, pointerId: 1 });
        Object.defineProperty(event, 'timeStamp', { value: (t += 400) });
        row.dispatchEvent(event);
      }
    }
    // At rest a pull down does nothing, and a pull up opens the topic last open: the first.
    pull(700, 780);
    expect(choose).not.toHaveBeenCalled();
    pull(700, 300);
    expect(choose).toHaveBeenLastCalledWith('black-holes');
    expect(sheet.style.height).toBe('');
    choose.mockClear();

    // Inside the Galaxy the pull up asks where, and a pull down shuts the map.
    const map = vi.fn<(open: boolean) => void>();
    const view = { picked: null, visiting: 'earth', past: null };
    const inside = galaxyDrawer(does({ map }))(host);
    inside.update({ ...shows(null), where: { inside: true, view: null } });
    const asked = [...container.querySelectorAll<HTMLElement>('.galaxy-topic-row')].at(-1);
    if (asked === undefined) throw new Error('no row');
    asked.setPointerCapture = vi.fn();
    vi.spyOn(asked, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 340, 40));
    const drag = (from: number, to: number): void => {
      for (const [type, y] of [
        ['pointerdown', from],
        ['pointermove', (from + to) / 2],
        ['pointermove', to],
        ['pointerup', to],
      ] as const) {
        const event = new PointerEvent(type, { clientY: y, isPrimary: true, pointerId: 1 });
        Object.defineProperty(event, 'timeStamp', { value: (t += 400) });
        asked.dispatchEvent(event);
      }
    };
    drag(700, 300);
    expect(map).toHaveBeenLastCalledWith(true);
    inside.update({ ...shows(null), where: { inside: true, view } });
    drag(400, 780);
    expect(map).toHaveBeenLastCalledWith(false);
    inside.update(null);

    drawer.update(shows('arms'));
    tall.mockReturnValue(new DOMRect(0, 0, 340, 384));
    pull(400, 150);
    expect(sheet.dataset['position']).toBe('full');
    tall.mockReturnValue(new DOMRect(0, 0, 340, 680));
    pull(100, 400);
    expect(sheet.dataset['position']).toBe('half');
    expect(choose).not.toHaveBeenCalled();
    tall.mockReturnValue(new DOMRect(0, 0, 340, 384));
    pull(400, 760);
    expect(choose).toHaveBeenLastCalledWith(null);
  });

  it('keeps the open topic in the row’s view on a narrow phone', () => {
    const { host, container, topic } = globe();
    const drawer = galaxyDrawer(does())(host);
    const row = container.querySelector<HTMLElement>('.galaxy-topic-row');
    const planets = topic('Planetary systems');
    const holes = topic('Black holes');
    if (row === null || planets === undefined || holes === undefined) throw new Error('no row');
    Object.defineProperty(row, 'clientWidth', { value: 300 });
    Object.defineProperty(planets, 'offsetLeft', { value: 280 });
    Object.defineProperty(planets, 'offsetWidth', { value: 70 });
    Object.defineProperty(holes, 'offsetLeft', { value: 0 });
    Object.defineProperty(holes, 'offsetWidth', { value: 110 });
    drawer.update(shows('planets'));
    expect(row.scrollLeft).toBe(58);
    drawer.update(shows('black-holes'));
    expect(row.scrollLeft).toBe(-8);
  });

  it('is there only while the Galaxy is seen as a whole, and comes back with its topic', () => {
    const at = globe();
    const { host, container, root, lines } = at;
    galaxyDrawer(does())(host).update(shows('arms'));
    for (const away of [1e12, 1e15]) {
      at.from(away);
      expect(root()?.hidden).toBe(true);
      expect(container.dataset['topics']).toBeUndefined();
    }
    at.from(MILKY_WAY_DISTANCE);
    expect(root()?.hidden).toBe(false);
    expect(lines()).toHaveLength(7);
  });
});

describe('the drawer on phones alone', () => {
  function mounted(matches: boolean) {
    const media = Object.assign(new EventTarget(), { matches });
    vi.spyOn(window, 'matchMedia').mockReturnValue(media as unknown as MediaQueryList);
    const at = globe();
    const change = vi.fn<(update: (state: ViewState) => ViewState) => void>();
    const refresh = vi.fn();
    const drawer = topicsOnPhones(
      {
        globe: { addLayer: (factory: (host: LayerHost) => unknown) => factory(at.host) },
        change,
        refresh,
      } as unknown as FeatureContext<'cards'>,
      { pickHole: vi.fn(), pickArm: vi.fn() },
      () => ({ holes, load: null }),
    );
    const topics = (
      state: ViewState,
      seen: Parameters<typeof drawer.show>[1],
      map: Parameters<typeof drawer.show>[2] = null,
    ) => drawer.show(state, seen, map);
    return { ...at, drawer, topics, change, refresh, media };
  }
  const space = { ma: 0, sunKm: [0, 0, 0], nebulae: true, formed: 1 } as const;

  it('has the link’s topic in force on a wide screen too, with no drawer (#2343)', () => {
    const { topics, root, refresh, media } = mounted(false);
    // The side panel is its drawer there (`sidePanel.ts`).
    expect(topics({ ...outside, topic: 'arms' }, space)?.topic).toBe('arms');
    expect(topics(outside, space)?.topic).toBe('rest');
    expect(topics(outside, { ...space, nebulae: false })?.topic).toBeNull();
    expect(root()?.hidden).toBe(true);
    // Turned upright, or made narrow, it is looked at again.
    media.matches = true;
    media.dispatchEvent(new Event('change'));
    expect(refresh).toHaveBeenCalledOnce();
    expect(topics({ ...outside, topic: 'arms' }, space)?.topic).toBe('arms');
    expect(root()?.hidden).toBe(false);
  });

  it('tells the drawer what the colours say, as the link has it (#2339)', () => {
    const { topics, body } = mounted(true);
    topics({ ...outside, topic: 'stars', colourBy: 'known' }, space);
    expect(body()?.querySelector('.star-colours [aria-pressed="true"]')?.textContent).toBe(
      'How we know it',
    );
    topics({ ...outside, topic: 'stars' }, space);
    expect(body()?.querySelector('.star-colours [aria-pressed="true"]')?.textContent).toBe(
      'True colours',
    );
  });

  it('tells the drawer the kind of star lit, as the link has it (#2341)', () => {
    const { topics, body } = mounted(true);
    topics({ ...outside, topic: 'stars', lit: 'hot-blue' }, space);
    // The chart is there once its stars are told of: here the feature gives none.
    expect(body()?.querySelector('.star-chart')?.hasAttribute('hidden')).toBe(true);
    expect(body()?.querySelector('.star-colours')?.hasAttribute('hidden')).toBe(false);
  });

  it('opens a topic without moving the camera or the time', () => {
    const { topics, topic, change } = mounted(true);
    expect(topics(outside, space)?.topic).toBe('rest');
    topic('Black holes')?.click();
    expect(change.mock.calls.at(-1)?.[0](outside)).toEqual({ ...outside, topic: 'black-holes' });
  });

  it('swaps a topic for the map and the map for a topic, and asks where inside the Galaxy', () => {
    const at = mounted(true);
    const { topics, topic, root, change, drawer } = at;
    expect(drawer.phone()).toBe(true);
    const mapped = { ...outside, layers: new Set(['milkyWay'] as const) };
    topics(outside, space);
    topic('Arms')?.click();
    expect(change.mock.calls.at(-1)?.[0](mapped)).toEqual({
      ...outside,
      topic: 'arms',
      layers: new Set(),
    });
    // In among the stars, past the Solar System: the one question, which opens the map's layer.
    const among = { ...outside, camera: { ...outside.camera, distance: 1e12 } };
    // The topics' own distance is the drawer's to judge, as the camera moves.
    expect(topics(among, space)?.topic).toBe('rest');
    at.from(1e12);
    expect(root()?.hidden).toBe(false);
    topic('Where am I?')?.click();
    expect(change.mock.calls.at(-1)?.[0]({ ...among, topic: 'arms' })).toEqual({
      ...among,
      topic: null,
      layers: new Set(['milkyWay']),
    });
    // Shut again, the layer goes off and the topic stays as it was.
    const view = { picked: null, visiting: 'earth', past: null };
    topics(among, space, view);
    topic('Where am I?')?.click();
    expect(change.mock.calls.at(-1)?.[0]({ ...mapped, topic: 'arms' })).toEqual({
      ...outside,
      topic: 'arms',
    });
    // On a visit to an arm the foot of the screen is the way back's, until the map is asked for.
    const visiting = { ...among, galactic: 'perseus' };
    const unsaid = { ma: 0, sunKm: space.sunKm, nebulae: false };
    topics(visiting, unsaid);
    expect(root()?.hidden).toBe(true);
    topics(visiting, unsaid, view);
    expect(root()?.dataset['position']).toBe('half');
    // A topic shut leaves the layers alone, and Escape at rest does nothing.
    topics({ ...outside, topic: 'arms' }, space);
    at.from(MILKY_WAY_DISTANCE);
    change.mockClear();
    topic('Arms')?.click();
    expect(change.mock.calls.at(-1)?.[0](mapped)).toEqual({ ...mapped, topic: null });
    topics(outside, space);
    change.mockClear();
    root()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(change).not.toHaveBeenCalled();
    // Not beside Earth, nor out beyond the Galaxy.
    for (const distance of [3, 1e15]) {
      topics({ ...outside, camera: { ...outside.camera, distance } }, { ...space, nebulae: false });
      expect(root()?.hidden).toBe(true);
    }
  });

  it('is away on a visit, before the Galaxy had formed, and off the globe', () => {
    const { topics, root } = mounted(true);
    for (const [state, seen] of [
      [outside, { ...space, nebulae: false }],
      [outside, { ...space, formed: 0.5 }],
      [{ ...outside, close: { kind: 'galaxy', id: 'm31' } }, space],
    ] as const) {
      expect(topics(state, seen)?.topic).toBeNull();
      expect(root()?.hidden).toBe(true);
    }
    expect(topics(outside, null)).toBeNull();
  });

  it('opens the whole list of black holes in the black holes’ place, where it is up', () => {
    const at = mounted(true);
    const { drawer, topics, root, lines, change } = at;
    expect(drawer.browse()).toBe(false);
    topics(outside, space);
    expect(drawer.browse()).toBe(true);
    const state = change.mock.calls.at(-1)?.[0](outside);
    expect(state?.topic).toBe('black-holes');
    topics({ ...outside, topic: 'black-holes' }, space);
    expect(root()?.dataset['position']).toBe('full');
    expect(lines()).toHaveLength(2 + 3 + 83);
    // On the way in, or on a visit to one of them, there is none to open yet.
    at.from(1e12);
    expect(drawer.browse()).toBe(false);
  });
});

describe('“Here” in the drawer: what a tap on the Galaxy found (#2334)', () => {
  const line = (name: string) => ({ name, kind: 'quiet', to: { 'data-pick': `galaxy:${name}` } });
  const found = (...names: string[]): NonNullable<DrawerShown['here']>['found'] => ({
    at: [100, 100],
    radius: 24,
    groups: [{ kind: 'black-holes', count: names.length, members: names.map(line) }],
    total: names.length,
    only: null,
  });
  const names = (container: HTMLElement) =>
    [...container.querySelectorAll('.galaxy-here li strong')].map((each) => each.textContent);

  it('opens at half height under its own title, with no topic marked, and shuts by its own way', () => {
    const { host, container, root, body, topic } = globe();
    const choose = vi.fn<(topic: GalaxyTopic | null) => void>();
    const close = vi.fn();
    const drawer = galaxyDrawer(does({ choose }))(host);
    drawer.update(shows('rest'));
    expect(root()?.dataset['position']).toBe('map');
    drawer.update({ ...shows('rest'), here: { found: found('Gaia BH1', 'Gaia BH2'), close } });
    expect(root()?.dataset['position']).toBe('half');
    expect(body()?.hidden).toBe(false);
    expect(body()?.querySelector('h2')?.textContent).toBe('Here');
    expect(container.dataset['topics']).toBe('here');
    expect(container.querySelector<HTMLElement>('.galaxy-here')?.hidden).toBe(false);
    expect(container.querySelector('.galaxy-here h3')?.textContent).toBe('2 black holes');
    expect(names(container)).toEqual(['Gaia BH1', 'Gaia BH2', 'All black holes']);
    expect(topic('Black holes')?.getAttribute('aria-pressed')).toBe('false');

    // Another tap, another patch: listed in the first one's place.
    drawer.update({ ...shows('rest'), here: { found: found('Cygnus X-1'), close } });
    expect(names(container)).toEqual(['Cygnus X-1', 'All black holes']);

    // Its close button and Escape shut what was found, not a topic.
    body()?.querySelector<HTMLButtonElement>('.galaxy-drawer-close')?.click();
    root()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(close).toHaveBeenCalledTimes(2);
    expect(choose).not.toHaveBeenCalled();
    // The last line of a kind opens its topic, where the whole list is.
    container.querySelector<HTMLButtonElement>('[data-here-all="black-holes"]')?.click();
    expect(choose).toHaveBeenLastCalledWith('black-holes');

    drawer.update(shows('rest'));
    expect(root()?.dataset['position']).toBe('map');
    expect(body()?.hidden).toBe(true);
    expect(container.dataset['topics']).toBe('rest');
  });

  it('takes the map’s place, gives way to a topic, and is not there in among the stars', () => {
    const at = globe();
    const { host, container, root, body } = at;
    const here = { found: found('Gaia BH1', 'Gaia BH2'), close: vi.fn() };
    const view = { picked: null, visiting: 'earth', past: null };
    const drawer = galaxyDrawer(does())(host);
    drawer.update({ ...shows('rest'), where: { inside: false, view }, here });
    expect(body()?.querySelector('h2')?.textContent).toBe('Here');
    expect(container.dataset['topics']).toBe('here');
    expect(container.querySelector<HTMLElement>('.galaxy-where')?.hidden).toBe(true);
    // The map again once what was found is shut.
    drawer.update({ ...shows('rest'), where: { inside: false, view } });
    expect(body()?.querySelector('h2')?.textContent).toBe('Where am I?');
    expect(container.querySelector<HTMLElement>('.galaxy-here')?.hidden).toBe(true);

    drawer.update({ ...shows('nebulae'), here });
    expect(body()?.querySelector('h2')?.textContent).toBe('Nebulae');
    expect(container.dataset['topics']).toBe('nebulae');
    expect(container.querySelector<HTMLElement>('.galaxy-here')?.hidden).toBe(true);

    drawer.update({ ...shows('rest'), here });
    expect(body()?.querySelector('h2')?.textContent).toBe('Here');
    at.from(1e12);
    expect(root()?.hidden).toBe(true);
  });
});
