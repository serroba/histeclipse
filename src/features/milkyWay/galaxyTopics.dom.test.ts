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
import { galaxyDrawer, topicsOnPhones, type DrawerAt, type DrawerShown } from './galaxyTopics';

const outside = defaultViewState(new Date('2026-12-26T00:00:00Z'));
const holes = data.holes as readonly BlackHole[];
const shows = (topic: DrawerShown['topic'], all: DrawerShown['holes'] = null): DrawerShown => ({
  topic,
  holes: all,
  load: null,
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
    const drawer = galaxyDrawer(choose, vi.fn())(host);
    expect(root()?.hidden).toBe(true);
    drawer.update(shows('rest'));
    expect(root()?.hidden).toBe(false);
    expect(root()?.dataset['position']).toBe('map');
    expect(body()?.hidden).toBe(true);
    expect(container.dataset['topics']).toBe('rest');
    expect(
      [...container.querySelectorAll('.galaxy-topic-row button')].map((each) => each.textContent),
    ).toEqual(['Black holes 82', 'Nebulae 4', 'Arms 7', 'Planets']);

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
    const drawer = galaxyDrawer(vi.fn(), vi.fn(), at)(host);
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
    const drawer = galaxyDrawer(vi.fn(), pickHole)(host);
    const picks = () => lines().map((line) => line.dataset['pick']);
    // The best known are there before the file of them all is.
    // Their file is asked for only once their list is on screen.
    const want = vi.fn();
    drawer.update({ ...shows('arms'), want });
    expect(want).not.toHaveBeenCalled();
    drawer.update({ ...shows('black-holes'), want });
    expect(want).toHaveBeenCalledOnce();
    expect(picks()).toEqual(['galaxy:centre', 'galaxy:gaia-bh1', 'galaxy:cygnus-x1']);
    expect(document.querySelector('.galaxy-drawer-list')?.textContent).toContain('Loading…');
    drawer.update(shows('black-holes', holes));
    expect(lines()).toHaveLength(3 + 82);
    expect(document.querySelector('.galaxy-drawer-said')?.textContent).toMatch(
      /Half of those a star left are within [\d,]+ light-years of the Sun\./,
    );
    expect(named(lines()[3] as HTMLElement)).toBe('Gaia BH27');
    lines()[3]?.click();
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

  it('is pulled by its row: up to open and to the whole list, down to shut', () => {
    const { host, root, container } = globe();
    const choose = vi.fn<(topic: GalaxyTopic | null) => void>();
    const drawer = galaxyDrawer(choose, vi.fn())(host);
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
    const drawer = galaxyDrawer(vi.fn(), vi.fn())(host);
    const row = container.querySelector<HTMLElement>('.galaxy-topic-row');
    const planets = topic('Planets');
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
    galaxyDrawer(vi.fn(), vi.fn())(host).update(shows('arms'));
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
      vi.fn(),
      () => ({ holes, load: null }),
    );
    return { ...at, drawer, topics: drawer.show, change, refresh, media };
  }
  const space = { ma: 0, sunKm: [0, 0, 0], nebulae: true, formed: 1 } as const;

  it('names every kind at once on a wide screen, whatever the link says', () => {
    const { topics, root, refresh, media } = mounted(false);
    expect(topics({ ...outside, topic: 'arms' }, space)?.topic).toBeNull();
    expect(root()?.hidden).toBe(true);
    // Turned upright, or made narrow, it is looked at again.
    media.matches = true;
    media.dispatchEvent(new Event('change'));
    expect(refresh).toHaveBeenCalledOnce();
    expect(topics({ ...outside, topic: 'arms' }, space)?.topic).toBe('arms');
    expect(root()?.hidden).toBe(false);
  });

  it('opens a topic without moving the camera or the time', () => {
    const { topics, topic, change } = mounted(true);
    expect(topics(outside, space)?.topic).toBe('rest');
    topic('Black holes')?.click();
    expect(change.mock.calls.at(-1)?.[0](outside)).toEqual({ ...outside, topic: 'black-holes' });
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
    expect(lines()).toHaveLength(3 + 82);
    // In among the stars there is no drawer: the list opens on its own.
    at.from(1e12);
    expect(drawer.browse()).toBe(false);
  });
});
