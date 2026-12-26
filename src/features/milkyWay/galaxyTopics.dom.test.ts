// @vitest-environment happy-dom
import { PerspectiveCamera } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { systems } from '../../data/planetarySystems';
import type { LayerHost } from '../../globe/layerHost';
import type { GalaxyTopic } from '../../state/slices/galaxy';
import { defaultViewState, MILKY_WAY_DISTANCE, type ViewState } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import { nebulae } from '../nebulae';
import { galaxyTopics, KNOWN_SYSTEMS, topicsOnPhones } from './galaxyTopics';

const outside = defaultViewState(new Date('2026-12-26T00:00:00Z'));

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
  const root = () => container.querySelector<HTMLElement>('.galaxy-topics');
  const topic = (label: string) =>
    [...container.querySelectorAll<HTMLButtonElement>('.galaxy-topic-row button')].find((button) =>
      button.textContent.startsWith(label),
    );
  const names = () => [
    ...container.querySelectorAll<HTMLButtonElement>('.galaxy-topic-names button'),
  ];
  return {
    host,
    container,
    root,
    topic,
    names,
    from(distance: number) {
      camera.position.z = distance;
      for (const hook of hooks) hook();
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the row of what is in the Galaxy (#2322)', () => {
  it('offers each kind with how many there are, and lines up the names of the one open', () => {
    const { host, container, root, topic, names } = globe();
    const choose = vi.fn<(topic: GalaxyTopic | null) => void>();
    const row = galaxyTopics(choose)(host);
    expect(root()?.hidden).toBe(true);
    row.update('rest');
    expect(root()?.hidden).toBe(false);
    expect(container.dataset['topics']).toBe('rest');
    expect(
      [...container.querySelectorAll('.galaxy-topic-row button')].map((each) => each.textContent),
    ).toEqual(['Black holes 82', 'Nebulae 4', 'Arms 7', 'Planets']);
    expect(names()).toHaveLength(0);

    topic('Nebulae')?.click();
    expect(choose).toHaveBeenLastCalledWith('nebulae');
    row.update('nebulae');
    expect(topic('Nebulae')?.getAttribute('aria-pressed')).toBe('true');
    expect(names().map((name) => name.textContent)).toEqual([
      'Pillars of Creation',
      'Lagoon',
      'Carina',
      'HH 47',
    ]);
    // All those in the Galaxy, by their whole names: SN 1987A is in another.
    expect(
      names()
        .map((name) => name.dataset['nebula'])
        .sort(),
    ).toEqual(nebulae.flatMap(({ id }) => (id === 'sn1987a' ? [] : [id])).sort());
    expect(names()[1]?.getAttribute('aria-label')).toBe('Lagoon Nebula');
    // Another tap closes it.
    topic('Nebulae')?.click();
    expect(choose).toHaveBeenLastCalledWith(null);
  });

  it('leads to each arm, black hole and system by its pick', () => {
    const { host, names } = globe();
    const row = galaxyTopics(vi.fn())(host);
    const picks = () => names().map((name) => name.dataset['pick']);
    row.update('black-holes');
    expect(picks()).toEqual([
      'galaxy:centre',
      'galaxy:gaia-bh1',
      'galaxy:cygnus-x1',
      'galaxy:black-holes',
    ]);
    expect(names().at(-1)?.textContent).toBe('All 82 ›');
    row.update('arms');
    expect(picks()).toHaveLength(7);
    expect(picks()).toContain('galaxy:perseus');
    row.update('planets');
    expect(picks()[0]).toBe('galaxy:nearby');
    // Each of the systems named is on the record, with its planets.
    for (const { hip } of KNOWN_SYSTEMS) {
      expect(picks()).toContain(`galaxy:system-${String(hip)}`);
      expect(systems.find((system) => system.hip === hip)?.planets.length).toBeGreaterThan(0);
    }
  });

  it('is there only while the Galaxy is seen as a whole, and comes back with its topic', () => {
    const at = globe();
    const { host, container, root, names } = at;
    galaxyTopics(vi.fn())(host).update('arms');
    for (const away of [1e12, 1e15]) {
      at.from(away);
      expect(root()?.hidden).toBe(true);
      expect(container.dataset['topics']).toBeUndefined();
    }
    at.from(MILKY_WAY_DISTANCE);
    expect(root()?.hidden).toBe(false);
    expect(names()).toHaveLength(7);
  });
});

describe('the row on phones alone', () => {
  function mounted(matches: boolean) {
    const media = Object.assign(new EventTarget(), { matches });
    vi.spyOn(window, 'matchMedia').mockReturnValue(media as unknown as MediaQueryList);
    const at = globe();
    const change = vi.fn<(update: (state: ViewState) => ViewState) => void>();
    const refresh = vi.fn();
    const topics = topicsOnPhones({
      globe: { addLayer: (factory: (host: LayerHost) => unknown) => factory(at.host) },
      change,
      refresh,
    } as unknown as FeatureContext<'cards'>);
    return { ...at, topics, change, refresh, media };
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
});
