// @vitest-environment happy-dom
import { BufferAttribute, Matrix4, PerspectiveCamera, Points, Vector3 } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import nearby from '../../../public/data/nearby-stars.json';
import { starPoints, type NearbyStars } from '../../data/nearbyStars';
import { systems } from '../../data/planetarySystems';
import type { LayerHost } from '../../globe/layerHost';
import { takeStar } from '../../ui/starArrival';
import { keepRoom } from './blackHoleRings';
import { approach } from './flight';
import { starFlights } from './starFlights';
import { NEIGHBOURHOOD, systemMarkers, targets } from './systemMarkers';

// The rule chooses names a few times a second at most (`nameBoard.ts`): here every frame is late
// enough for a choice, and a kind's names are drawn the frame after it offers them.
let clock = 0;
const late = () => {
  // From the real clock on: the board has already chosen once by it, however slow the machine.
  clock = Math.max(clock, performance.now());
  return vi.spyOn(performance, 'now').mockImplementation(() => (clock += 1000));
};

const stars = starPoints(nearby as unknown as NearbyStars, () => [1, 1, 1]);
const ly = NEIGHBOURHOOD / 480;

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

function setup() {
  const container = document.createElement('div');
  document.body.append(container);
  Object.defineProperties(container, {
    clientWidth: { value: 1000, configurable: true },
    clientHeight: { value: 800 },
  });
  const camera = new PerspectiveCamera(35, 1.25, 0.0001, 2e15);
  const cloud = new Points();
  cloud.geometry.setAttribute('planetHost', new BufferAttribute(new Float32Array(stars.count), 1));
  cloud.matrix.makeScale(ly, ly, ly);
  const hooks: (() => void)[] = [];
  const host = {
    camera,
    container,
    requestRender: vi.fn(),
    pickable: vi.fn(),
    afterRender: (fn: () => void) => hooks.push(fn),
  } as unknown as LayerHost;
  const visit = vi.fn();
  const update = systemMarkers(host, stars, cloud, starFlights(host, stars, cloud, visit));
  update(cloud.matrix);
  function frame(distance: number) {
    camera.position.set(0, 0, distance * ly);
    camera.updateMatrixWorld();
    for (const hook of [...hooks, ...hooks]) hook();
  }
  return { host, frame, cloud, container, visit, update };
}

it('uses all 759 Hipparcos positions and rejects mismatched distances', () => {
  const hosts = targets(stars, systems);
  expect(hosts).toHaveLength(759);
  expect(hosts.find((host) => host.hip === 1475)?.label).toBe(
    'GJ 15 A · 2 reported planets · 1 disputed',
  );
  expect(hosts[0]?.label).toBe('Proxima Cen · 2 planets');
  expect(hosts.some(({ label }) => label.endsWith(' · 1 planet'))).toBe(true);
  expect(hosts[0]?.distance).toBeCloseTo(4.24, 1);
  expect(targets({ ...stars, positions: new Float32Array(0) }, systems)).toEqual([]);
});

it('resolves the Sun’s neighbourhood into separated labels, including on a phone', async () => {
  const { host, frame, container, update, visit } = setup();
  await vi.dynamicImportSettled();
  const render = vi.spyOn(host, 'requestRender').mockClear();
  frame(240000);
  expect(render).toHaveBeenCalledOnce();
  frame(240000);
  expect(render).toHaveBeenCalledOnce();
  expect(container.querySelector<HTMLButtonElement>('.host-jump')?.hidden).toBe(false);
  // From 20 light-years the rule names the stars with a name of their own (`nameRule.ts`).
  const clockSet = late();
  frame(20);
  clockSet.mockRestore();
  const names = [...container.querySelectorAll<HTMLButtonElement>('.host-star-name')];
  expect(names.map(({ textContent }) => textContent)).toContain('Proxima Cen');
  expect(names.length).toBeLessThanOrEqual(12);
  const button = names[0];
  if (!button) throw new Error('Missing nearby star');
  const id = button.dataset['host']?.split('-')[1];
  expect(container.querySelector<HTMLElement>('.host-star')?.title).toContain('ly');
  // No dot wears a name of its own making: a catalogue number shows only on its card.
  expect(container.querySelector('.host-star.named')).toBeNull();
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  button.click();
  expect(visit).toHaveBeenCalledWith(Number(id));
  Object.defineProperty(container, 'clientWidth', { value: 390 });
  for (const range of [1, 30, 100, 480, 1000, 3000]) {
    frame(range);
    expect(container.querySelectorAll('.host-star').length).toBeLessThanOrEqual(18);
  }
  frame(480);
  expect(container.querySelector('.host-star')).not.toBeNull();
  frame(5000);
  expect(container.querySelector('.host-star')).toBeNull();
  update(null);
  frame(480);
  expect(container.querySelector<HTMLElement>('.host-stars')?.hidden).toBe(true);
});

it('moves the stars relative to the eye and restores the original matrix on arrival or cancellation', () => {
  const { host, cloud, frame } = setup();
  frame(480);
  const start = cloud.matrix.clone();
  const frames = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(7);
  const done = vi.fn();
  const flight = () => approach(host, cloud, new Vector3(1, 2, 3), { arrive: done });
  const first = flight();
  frames.mock.calls.at(-1)?.[0](performance.now() + 500);
  expect(cloud.matrix.equals(start)).toBe(false);
  first?.cancel();
  expect(cloud.matrix.equals(start)).toBe(true);
  expect(done).not.toHaveBeenCalled();
  flight();
  frames.mock.calls.at(-1)?.[0](performance.now() + 1200);
  expect(done).toHaveBeenCalledOnce();
  expect(cloud.matrix.equals(start)).toBe(false);
  expect(host.container.querySelector('.star-approach')).not.toBeNull();
  takeStar(document)?.release();
  expect(host.container.querySelector('.star-approach')).toBeNull();
  expect(cloud.matrix).toEqual(new Matrix4().makeScale(ly, ly, ly));
});

it('keeps the sky clear behind the HUD, the timeline and the Sun label', async () => {
  const { container, frame, visit } = setup();
  await vi.dynamicImportSettled();
  const panel = (className: string, rect: DOMRect) => {
    const panel = document.createElement('div');
    panel.className = className;
    panel.getBoundingClientRect = () => rect;
    container.append(panel);
    return panel;
  };
  panel('hud', new DOMRect(0, 0, 500, 400));
  panel('bottom', new DOMRect(0, 620, 1000, 180));
  panel('sun', new DOMRect(500, 400, 35, 16)).dataset['pick'] = 'galaxy:sun';
  frame(480);
  const buttons = container.querySelectorAll<HTMLButtonElement>('.host-star');
  expect(buttons.length).toBeGreaterThan(0);
  for (const button of buttons) {
    const [x = 0, y = 0] = button.style.transform.match(/[\d.]+/g)?.map(Number) ?? [];
    expect(x < 516 && y < 416).toBe(false);
    expect(y).toBeLessThanOrEqual(604);
    expect(Math.abs(x - 500) < 44 && Math.abs(y - 400) < 26).toBe(false);
  }
  container.querySelector<HTMLButtonElement>('.host-jump')?.click();
  expect(visit).not.toHaveBeenCalled();
});

it('gives its name way to the names of black holes and arms already there, its dot kept', async () => {
  const { container, frame } = setup();
  await vi.dynamicImportSettled();
  late();
  // Each name 80 px by 16, as no page is laid out here.
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(80);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(16);
  const places = (selector: string) =>
    [...container.querySelectorAll<HTMLElement>(selector)].map(
      ({ style }) =>
        style.transform
          .match(/[\d.]+/g)
          ?.map(Number)
          .slice(0, 2) ?? [],
    );
  frame(20);
  /** Whether a system's dot is at a place, to the pixel a name is put at. */
  const dotAt = (x: number, y: number) =>
    places('.host-star').some(([u = 0, v = 0]) => Math.abs(u - x) <= 1 && Math.abs(v - y) <= 1);
  const [x = 0, y = 0] = places('.host-star-name').find(([u = 0, v = 0]) => dotAt(u, v)) ?? [];
  expect(dotAt(x, y)).toBe(true);
  // A name just right of one system's star, where that system's own name was.
  const box = new DOMRect(x + 30, y - 8, 60, 16);
  const name = document.createElement('button');
  name.className = 'space-name black-hole-name';
  name.getBoundingClientRect = () => box;
  container.append(name);
  frame(20);
  expect(places('.host-star-name').length).toBeGreaterThan(0);
  for (const [u = 0, v = 0] of places('.host-star-name'))
    expect(u + 84 > box.left && u - 4 < box.right && v + 12 > box.top && v - 12 < box.bottom).toBe(
      false,
    );
  // The system itself is still there to tap.
  expect(dotAt(x, y)).toBe(true);
  // A star name or the open list over the orbit would intercept its tap.
  name.getBoundingClientRect = () => new DOMRect(x - 10, y - 8, 60, 16);
  for (const obstacle of ['star-space-name', 'galaxy-drawer', 'galaxy-panel']) {
    name.className = obstacle;
    frame(20);
    expect(dotAt(x, y)).toBe(false);
  }
  name.remove();
  frame(20);
  expect(dotAt(x, y)).toBe(true);
});

it('retains inner systems alongside the focus band and marks hosts independent of label collisions', async () => {
  const { container, cloud, frame } = setup();
  await vi.dynamicImportSettled();
  const mask = cloud.geometry.getAttribute('planetHost');
  expect(Array.from(mask.array).filter((v) => v === 1)).toHaveLength(759);
  for (const range of [240, 480, 960]) {
    frame(range);
    const ids = new Set(
      [...container.querySelectorAll<HTMLButtonElement>('.host-star')].map(
        (button) => button.dataset['host'],
      ),
    );
    const shown = targets(stars, systems).filter(({ hip }) => ids.has('host-' + String(hip)));
    expect(shown.some((t) => t.distance < range * 0.18)).toBe(true);
    expect(shown.some((t) => t.distance >= range * 0.18)).toBe(true);
  }
});

it('marks the systems with nothing open, and brighter while Planetary systems is', async () => {
  const { frame, container, update, cloud } = setup();
  await vi.dynamicImportSettled();
  const layer = container.querySelector('.host-stars');
  frame(100);
  expect(container.querySelectorAll('.host-star').length).toBeGreaterThan(0);
  expect(layer?.classList.contains('is-open')).toBe(false);
  update(cloud.matrix, true);
  expect(layer?.classList.contains('is-open')).toBe(true);
  update(cloud.matrix);
  expect(layer?.classList.contains('is-open')).toBe(false);
});

it('keeps a system’s mark off a black hole’s, so that each can be tapped', async () => {
  const { frame, container } = setup();
  await vi.dynamicImportSettled();
  const places = () =>
    [...container.querySelectorAll<HTMLElement>('.host-star')].map((star) =>
      (star.style.transform.match(/-?[\d.]+/g) ?? []).map(Number),
    );
  frame(100);
  const [x = 0, y = 0] = places()[0] ?? [];
  keepRoom(container, [[x + 20, y + 10]]);
  frame(100);
  expect(places().length).toBeGreaterThan(0);
  expect(places()).not.toContainEqual([x, y]);
  for (const [u = 0, v = 0] of places())
    expect(Math.abs(u - x - 20) < 27 && Math.abs(v - y - 10) < 23).toBe(false);
  // The black holes away again, it is back in its place.
  keepRoom(container, []);
  frame(100);
  expect(places()).toContainEqual([x, y]);
});
