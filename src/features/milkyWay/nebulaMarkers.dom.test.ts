// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Group, PerspectiveCamera, Scene, Vector3 } from 'three';
import type { LayerHost } from '../../globe/layerHost';
import { nebulae } from '../nebulae';
import { KM_PER_KPC, modelToJ2000, sunInModel } from './galaxyPlacement';
import { nebulaPosition, nebulaMarkers, untangle } from './nebulaMarkers';
import { nebulaFlight } from './nebulaFlight';
import type { TopicShown } from './topicLight';

// The rule chooses names a few times a second at most (`nameBoard.ts`): here every frame is late
// enough for a choice, and a kind's names are drawn the frame after it offers them.
let clock = 0;
beforeEach(() => {
  vi.spyOn(performance, 'now').mockImplementation(() => (clock += 1000));
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

it('recovers the NASA field coordinates and distances through the galaxy placement transform', () => {
  const fields = [
    [159.2458333, -58.6166667, 7600],
    [274.7007083, -13.8072306, 6500],
    [270.9041667, -24.3866667, 4000],
    [126.4366667, -51.0575, 1470],
    [83.86679167, -69.26994444, 163000],
  ];
  nebulae.forEach((item, i) => {
    const [x, y, z] = modelToJ2000(nebulaPosition(item).toArray(), sunInModel(0), [0, 0, 0]);
    const d = Math.hypot(x, y, z);
    expect((360 + (Math.atan2(y, x) * 180) / Math.PI) % 360).toBeCloseTo(Number(fields[i]?.[0]), 5);
    expect((Math.asin(z / d) * 180) / Math.PI).toBeCloseTo(Number(fields[i]?.[1]), 5);
    expect(d / 9460730472580.8).toBeCloseTo(Number(fields[i]?.[2]), item.id === 'sn1987a' ? 0 : 1);
  });
});

function setup() {
  const camera = new PerspectiveCamera(35, 1, 0.001, 2e15);
  camera.position.z = 3.6e14;
  camera.updateMatrixWorld();
  const scene = new Scene();
  const galaxy = new Group();
  galaxy.matrix.makeScale(KM_PER_KPC / 6378, KM_PER_KPC / 6378, KM_PER_KPC / 6378);
  const stars = new Group();
  stars.name = 'nearby-stars';
  scene.add(galaxy, stars);
  const container = document.createElement('div');
  document.body.append(container);
  Object.defineProperties(container, {
    clientWidth: { value: 1024, configurable: true },
    clientHeight: { value: 720 },
  });
  const hooks: (() => void)[] = [];
  const host = {
    camera,
    container,
    scene,
    requestRender: vi.fn(),
    pickable: vi.fn(),
    afterRender: (f: () => void) => hooks.push(f),
  } as unknown as LayerHost;
  return {
    host,
    galaxy,
    stars,
    frame: () => {
      [...hooks, ...hooks].forEach((f) => {
        f();
      });
    },
  };
}

it('projects four Galactic targets, keeps mobile labels apart and hides them in other epochs and behind the camera', () => {
  const { host, galaxy, frame } = setup();
  let enabled = true;
  nebulaMarkers(host, galaxy, () => enabled);
  const obstacle = document.createElement('div');
  obstacle.className = 'hud';
  host.container.append(obstacle);
  vi.spyOn(obstacle, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 310, 190));
  const layer = host.container.querySelector<HTMLElement>('.neb-map');
  for (const width of [1024, 390]) {
    Object.defineProperty(host.container, 'clientWidth', { value: width });
    frame();
    const pins = host.container.querySelectorAll<HTMLButtonElement>('.neb-pin:not([hidden])');
    expect(pins).toHaveLength(4);
    expect(host.container.querySelector('[data-nebula="sn1987a"]')).toBeNull();
    expect(new Set([...pins].map((p) => p.style.transform)).size).toBe(4);
  }
  host.camera.rotateY(Math.PI);
  host.camera.updateMatrixWorld();
  frame();
  expect(host.container.querySelectorAll('.neb-pin[hidden]')).toHaveLength(4);
  enabled = false;
  frame();
  expect(layer?.hidden).toBe(true);
});

it('lies under the Galaxy’s names, its dots small round the Sun and whole where there is room', () => {
  const { host, galaxy, frame } = setup();
  const names = document.createElement('div');
  names.className = 'galaxy-labels';
  host.container.append(names);
  nebulaMarkers(host, galaxy, () => true);
  const layer = host.container.querySelector('.neb-map');
  expect(layer?.nextElementSibling).toBe(names);
  const grown = (id: string) =>
    Number(
      host.container
        .querySelector<HTMLElement>(`[data-nebula="${id}"]:not([hidden]) i`)
        ?.style.getPropertyValue('--grown'),
    );
  // From outside the Galaxy HH 47, the nearest, falls beside the Sun; Carina stands clear of it.
  frame();
  expect(grown('hh47')).toBe(0);
  expect(grown('carina')).toBe(1);
  // Nearer, over the Sun, they draw apart.
  const [x, y] = sunInModel(0).map((kpc) => (kpc * KM_PER_KPC) / 6378);
  host.camera.position.set(x ?? 0, y ?? 0, 3e13);
  host.camera.updateMatrixWorld();
  frame();
  expect(grown('hh47')).toBe(1);
});

it('gives crossed labels each other’s places, so no two leaders cross', () => {
  type Leader = Parameters<typeof untangle>[0][number];
  const at = (x: number, y: number, u: number, v: number) =>
    ({ spot: { x, y }, place: { x: u, y: v, w: 50, h: 16 } }) as Leader;
  const leaders = [at(100, 100, 0, 200), at(100, 120, 0, 40)];
  untangle(leaders);
  expect(leaders.map(({ place }) => place.y)).toEqual([40, 200]);
});

it.each(['inside', 'ended'])(
  'moves the Galaxy along the way and restores both layers and the camera once %s',
  (outcome) => {
    const { host, galaxy, stars } = setup();
    const eye = host.camera.position.clone();
    const dialog = document.createElement('dialog');
    const field = document.createElement('div');
    document.body.append(dialog);
    dialog.append(field);
    const way = nebulaFlight(host, galaxy, new Vector3(1e13, 1e12, 0))(dialog, field);
    way.at(0);
    expect(galaxy.parent?.position.length()).toBeLessThan(1);
    way.at(0.5);
    expect(galaxy.parent?.position.length()).toBeGreaterThan(1e12);
    expect(host.container.classList.contains('neb-travelling')).toBe(true);
    expect(field.style.transform).toContain('scale(');
    expect(Number(dialog.style.getPropertyValue('--neb-sky'))).toBeGreaterThan(0);
    // Back towards the map, then out again: the same way both directions.
    way.at(0.2);
    way.at(0.6);
    if (outcome === 'inside') way.at(1);
    else way.end();
    expect(galaxy.parent).toBe(host.scene);
    expect(stars.parent).toBe(host.scene);
    expect(host.camera.position).toEqual(eye);
    expect(host.container.classList.contains('neb-travelling')).toBe(false);
    expect(field.style.transform).toBe('');
  },
);

it('opens the selected field immediately with reduced motion and releases the viewer on Escape', async () => {
  const { host, galaxy, frame } = setup();
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  vi.spyOn(HTMLImageElement.prototype, 'decode').mockRejectedValue(new Error('offline'));
  nebulaMarkers(host, galaxy, () => true);
  frame();
  host.container.querySelector<HTMLButtonElement>('[data-nebula="lagoon"]')?.click();
  await vi.dynamicImportSettled();
  const dialog = document.querySelector('dialog');
  expect(dialog?.querySelector('h2')?.textContent).toBe('Lagoon Nebula');
  expect(dialog?.classList.contains('neb-passage')).toBe(false);
  expect(galaxy.parent).toBe(host.scene);
  dialog?.dispatchEvent(new Event('cancel', { cancelable: true }));
  expect(document.querySelector('dialog')).toBeNull();
});

it('on a phone is a glint at its place at rest, a dot to tap with the nebulae open, and away with another kind (#2332)', async () => {
  const { host, galaxy, frame } = setup();
  let topic: TopicShown | null = 'rest';
  nebulaMarkers(
    host,
    galaxy,
    () => true,
    () => topic,
  );
  const layer = host.container.querySelector('.neb-map');
  const has = (name: string) => layer?.classList.contains(name);
  const leaders = () =>
    [...host.container.querySelectorAll<HTMLElement>('.neb-pin i')].map((line) => line.style.width);
  const tapPin = () => {
    const pin = host.container.querySelector<HTMLElement>('.neb-pin[data-nebula="lagoon"]');
    pin?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  };
  frame();
  expect(leaders()).toEqual(['0px', '0px', '0px', '0px']);
  expect([has('is-dots'), has('is-open'), has('is-away')]).toEqual([true, false, false]);
  // A glint is not there to tap.
  tapPin();
  await vi.dynamicImportSettled();
  expect(document.querySelector('dialog')).toBeNull();
  topic = 'arms';
  frame();
  expect([has('is-dots'), has('is-open'), has('is-away')]).toEqual([true, false, true]);
  tapPin();
  await vi.dynamicImportSettled();
  expect(document.querySelector('dialog')).toBeNull();
  // A wide screen has their names, at the ends of their leaders.
  topic = null;
  frame();
  expect(has('is-dots')).toBe(false);
  // But for the one whose only name is a catalogue's number (HH 47): its dot alone (#2335).
  expect(leaders().filter((width) => width === '0px')).toHaveLength(1);
  const unnamed = [...host.container.querySelectorAll<HTMLElement>('.neb-pin.is-unnamed')];
  expect(unnamed.map(({ dataset }) => dataset['nebula'])).toEqual(['hh47']);
  // With the nebulae open, a dot opens its nebula, and the rule names those there is room for.
  topic = 'nebulae';
  frame();
  expect(host.container.querySelectorAll('.neb-pin.is-unnamed')).toHaveLength(0);
  const named = [...host.container.querySelectorAll<HTMLElement>('.nebula-space-name')];
  expect(named.map(({ dataset }) => dataset['nebula'])).toContain('hh47');
  expect([has('is-dots'), has('is-open'), has('is-away')]).toEqual([true, true, false]);
  tapPin();
  await vi.dynamicImportSettled();
  expect(document.querySelector('dialog')).not.toBeNull();
});

it('opens a nebula from its name in the row as from its pin, and leaves other taps alone', () => {
  const { host, galaxy } = setup();
  nebulaMarkers(host, galaxy, () => true);
  const name = document.createElement('button');
  host.container.append(name);
  const reached = vi.fn();
  host.container.parentElement?.addEventListener('click', reached, { once: true });
  const opened = () => document.querySelector('dialog h2')?.textContent;
  name.click();
  expect(reached).toHaveBeenCalledOnce();
  expect(opened()).toBeUndefined();
  name.dataset['nebula'] = 'lagoon';
  name.click();
  expect(opened()).toBe('Lagoon Nebula');
});

it('on a phone, with the nebulae open, opens the dot nearest the tap, whichever of those crowded there lies on top (#2322)', () => {
  const { host, galaxy, frame } = setup();
  nebulaMarkers(
    host,
    galaxy,
    () => true,
    () => 'nebulae',
  );
  frame();
  const dot = (id: string) => host.container.querySelector<HTMLElement>(`[data-nebula="${id}"]`);
  const [x = 0, y = 0] = (dot('carina')?.style.transform.match(/-?[\d.]+(?=px)/g) ?? []).map(
    Number,
  );
  const opened = () => [...document.querySelectorAll('dialog h2')].at(-1)?.textContent;
  const at = { bubbles: true, clientX: x + 1, clientY: y - 1 };
  dot('hh47')?.dispatchEvent(new MouseEvent('click', { ...at, detail: 1 }));
  expect(opened()).toBe('Carina Nebula');
  // From the keyboard, the one it is on.
  dot('hh47')?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
  expect(opened()).toBe('HH 47');
});
