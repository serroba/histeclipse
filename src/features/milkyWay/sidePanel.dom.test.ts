// @vitest-environment happy-dom
import { PerspectiveCamera } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { LayerHost } from '../../globe/layerHost';
import { MILKY_WAY_DISTANCE } from '../../state/viewState';
import type { GalaxyFound } from './hereBody';
import { galaxyPanel, panelOpen, type PanelShown, type PanelStands } from './sidePanel';
import { WHOLE_FROM } from './topicLight';

const view = { picked: null, visiting: 'earth', past: null } as const;
const shows = (given: Partial<PanelShown> = {}): PanelShown => ({
  view: null,
  topic: null,
  whole: 'rest',
  holes: null,
  load: null,
  ...given,
});
const found: GalaxyFound = {
  at: [10, 10],
  radius: 22,
  total: 2,
  only: null,
  groups: [
    {
      kind: 'nebulae',
      count: 2,
      members: [
        { name: 'Lagoon Nebula', kind: 'nebula' },
        { name: 'Trifid Nebula', kind: 'nebula' },
      ],
    },
  ],
};

function mounted() {
  const container = document.createElement('div');
  document.body.replaceChildren(container);
  const camera = new PerspectiveCamera();
  camera.position.z = MILKY_WAY_DISTANCE;
  const hooks: (() => void)[] = [];
  const does = {
    choose: vi.fn(),
    where: vi.fn(),
    pickHole: vi.fn(),
    pickArm: vi.fn(),
    beyond: vi.fn(),
  };
  const stands: PanelStands = { unfold: () => false };
  const panel = galaxyPanel(
    does,
    stands,
  )({
    container,
    camera,
    pickable: vi.fn(),
    afterRender: (hook: () => void) => hooks.push(hook),
  } as unknown as LayerHost);
  const root = () => container.querySelector<HTMLElement>('.galaxy-panel');
  const button = (id: string) =>
    container.querySelector<HTMLButtonElement>(`.galaxy-panel-topics [data-topic="${id}"]`);
  return {
    panel,
    does,
    stands,
    container,
    root,
    button,
    body: () => container.querySelector<HTMLElement>('.galaxy-drawer-body'),
    pressed: () =>
      [...container.querySelectorAll('.galaxy-panel-topics [aria-pressed="true"]')].map(
        ({ textContent }) => textContent,
      ),
    from: (distance: number): void => {
      camera.position.z = distance;
      for (const hook of hooks) hook();
    },
  };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('what the side panel has open', () => {
  const far = MILKY_WAY_DISTANCE;
  it('stands as its row while the Galaxy is seen whole, and wherever the layer is on', () => {
    expect(panelOpen(null, far)).toBeNull();
    expect(panelOpen(shows(), far)).toBe('rest');
    // In among the stars there is no whole Galaxy to pick a kind from.
    expect(panelOpen(shows(), WHOLE_FROM / 2)).toBeNull();
    expect(panelOpen(shows({ whole: null }), far)).toBeNull();
    expect(panelOpen(shows({ view }), WHOLE_FROM / 2)).toBe('where');
    expect(panelOpen(shows({ view, whole: null }), far)).toBe('where');
  });

  it('opens the link’s topic with the layer off, and over the map with it on', () => {
    expect(panelOpen(shows({ topic: 'arms', whole: 'arms' }), far)).toBe('arms');
    expect(panelOpen(shows({ topic: 'arms', whole: 'arms', view }), far)).toBe('arms');
    expect(panelOpen(shows({ topic: 'arms', whole: null, view }), far)).toBe('arms');
    expect(panelOpen(shows({ topic: 'arms', whole: 'arms' }), WHOLE_FROM / 2)).toBeNull();
  });

  it('lists what a click found while no topic is open', () => {
    const here = { found, close: vi.fn() };
    expect(panelOpen(shows({ here }), far)).toBe('here');
    expect(panelOpen(shows({ here, view }), far)).toBe('here');
    expect(panelOpen(shows({ here, topic: 'stars', whole: 'stars' }), far)).toBe('stars');
    expect(panelOpen(shows({ here: null }), far)).toBe('rest');
  });
});

describe('the Galaxy’s side panel on a wide screen (#2343)', () => {
  it('is its row alone at rest, and opens a topic that the same button shuts', () => {
    const { panel, does, root, body, button, pressed, container, stands } = mounted();
    expect(root()?.hidden).toBe(true);
    expect(stands.unfold()).toBe(false);
    panel.update(shows());
    expect(root()?.hidden).toBe(false);
    expect(root()?.dataset['open']).toBe('rest');
    expect(body()?.hidden).toBe(true);
    expect(pressed()).toEqual([]);
    expect(container.hasAttribute('data-galaxy-panel')).toBe(true);
    expect(stands.unfold()).toBe(true);

    button('black-holes')?.click();
    expect(does.choose).toHaveBeenLastCalledWith('black-holes');
    panel.update(shows({ topic: 'black-holes', whole: 'black-holes' }));
    expect(pressed()).toEqual(['Black holes']);
    expect(button('black-holes')?.getAttribute('aria-expanded')).toBe('true');
    expect(body()?.hidden).toBe(false);
    expect(body()?.querySelector('h2')?.textContent).toBe('Black holes');
    expect(body()?.querySelector('.galaxy-drawer-key')?.textContent).toContain('giant');

    button('black-holes')?.click();
    expect(does.choose).toHaveBeenLastCalledWith(null);
    button('arms')?.click();
    expect(does.choose).toHaveBeenLastCalledWith('arms');
    // Its × shuts it too.
    body()?.querySelector<HTMLButtonElement>('.galaxy-drawer-close')?.click();
    expect(does.choose).toHaveBeenLastCalledWith(null);
    body()?.querySelector<HTMLButtonElement>('.galaxy-drawer-size')?.click();
    panel.update(null);
    expect(root()?.hidden).toBe(true);
    expect(container.hasAttribute('data-galaxy-panel')).toBe(false);
  });

  it('opens and shuts the map by “Where am I?”', () => {
    const { panel, does, body, button, pressed } = mounted();
    panel.update(shows());
    button('where')?.click();
    expect(does.where).toHaveBeenLastCalledWith(true);
    panel.update(shows({ view }));
    expect(pressed()).toEqual(['Where am I?']);
    expect(body()?.querySelector('h2')?.textContent).toBe('Where am I?');
    button('where')?.click();
    expect(does.where).toHaveBeenLastCalledWith(false);
    body()?.querySelector<HTMLButtonElement>('.galaxy-drawer-close')?.click();
    expect(does.where).toHaveBeenCalledTimes(3);
    expect(does.where).toHaveBeenLastCalledWith(false);
    // From a topic it is the map again.
    panel.update(shows({ view, topic: 'stars', whole: 'stars' }));
    button('where')?.click();
    expect(does.where).toHaveBeenLastCalledWith(true);
  });

  it('lists what a click on the Galaxy found under “Here”, which × or the map shuts', () => {
    const { panel, does, body, button, pressed } = mounted();
    const close = vi.fn();
    panel.update(shows({ here: { found, close } }));
    expect(pressed()).toEqual([]);
    expect(body()?.hidden).toBe(false);
    expect(body()?.querySelector('h2')?.textContent).toBe('Here');
    expect(body()?.textContent).toContain('Lagoon Nebula');
    body()?.querySelector<HTMLButtonElement>('.galaxy-drawer-close')?.click();
    expect(close).toHaveBeenCalledOnce();
    button('where')?.click();
    expect(close).toHaveBeenCalledTimes(2);
    expect(does.where).toHaveBeenLastCalledWith(true);
    // The way on to a kind's whole list opens its topic.
    body()?.querySelector<HTMLButtonElement>('[data-here-all="nebulae"]')?.click();
    expect(does.choose).toHaveBeenLastCalledWith('nebulae');
  });

  it('goes with the whole Galaxy as the camera goes in among the stars, unless the layer is on', () => {
    const { panel, root, body, from, stands } = mounted();
    panel.update(shows());
    from(WHOLE_FROM / 2);
    expect(root()?.hidden).toBe(true);
    expect(stands.unfold()).toBe(false);
    from(MILKY_WAY_DISTANCE);
    expect(root()?.hidden).toBe(false);
    // Nothing is laid out again while nothing changes.
    const title = body()?.querySelector('h2');
    from(MILKY_WAY_DISTANCE * 1.1);
    expect(body()?.querySelector('h2')).toBe(title);
    panel.update(shows({ view }));
    from(WHOLE_FROM / 2);
    expect(root()?.hidden).toBe(false);
    expect(root()?.dataset['open']).toBe('where');
  });

  it('keeps the key and systems in reach when the camera comes in among today’s stars', () => {
    const { panel, from, button, body, root } = mounted();
    panel.update(shows({ inside: true }));
    from(WHOLE_FROM / 2);
    expect(root()?.dataset['open']).toBe('rest');
    expect(button('arms')?.hidden).toBe(true);
    expect(button('black-holes')?.textContent).toBe('Map key');
    panel.update(shows({ inside: true, topic: 'black-holes', whole: 'black-holes' }));
    expect(body()?.querySelector('h2')?.textContent).toBe('Map key');
    expect(body()?.querySelector('.galaxy-drawer-key')?.textContent).toContain(
      'Star touching the band',
    );
    panel.update(shows({ inside: true, topic: 'planets', whole: 'planets' }));
    expect(button('planets')?.getAttribute('aria-pressed')).toBe('true');
    expect(body()?.querySelector('h2')?.textContent).toBe('759 planetary systems');
    from(MILKY_WAY_DISTANCE);
    expect(button('arms')?.hidden).toBe(false);
    expect(button('black-holes')?.textContent).toBe('Black holes');
    expect(body()?.querySelector('h2')?.textContent).toBe('Planetary systems');
  });

  it('unfolds, and its column with it, for what is asked for in it', () => {
    const { panel, root, stands } = mounted();
    panel.update(shows({ topic: 'stars', whole: 'stars' }));
    const column = root()?.closest('.globe-panels');
    root()?.querySelector<HTMLButtonElement>('.globe-panel-fold')?.click();
    column?.querySelector<HTMLButtonElement>('.globe-panels-grip')?.click();
    expect(root()?.classList.contains('is-folded')).toBe(true);
    expect(column?.classList.contains('is-folded')).toBe(true);
    expect(stands.unfold()).toBe(true);
    expect(root()?.classList.contains('is-folded')).toBe(false);
    expect(column?.classList.contains('is-folded')).toBe(false);
  });

  it('is made without being told where it stands', () => {
    const container = document.createElement('div');
    document.body.replaceChildren(container);
    const layer = galaxyPanel({
      choose: vi.fn(),
      where: vi.fn(),
      pickHole: vi.fn(),
      pickArm: vi.fn(),
      beyond: vi.fn(),
    })({
      container,
      camera: new PerspectiveCamera(),
      pickable: vi.fn(),
      afterRender: vi.fn(),
    } as unknown as LayerHost);
    layer.update(shows({ view }));
    expect(container.querySelector<HTMLElement>('.galaxy-panel')?.hidden).toBe(false);
  });
});
