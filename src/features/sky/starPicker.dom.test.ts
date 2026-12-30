// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import hipData from '../../../public/data/hip-stars.json';
import skyData from '../../../public/data/sky.json';
import nearby from '../../../public/data/nearby-stars.json';
import { systems } from '../../data/planetarySystems';
import extra from './extraStars.json';
import namesData from '../../../public/data/star-names.json';
import { loadSky } from '../../data/sky';
import { loadStarNames } from '../../data/starNames';
import { loadHipStars, withFigureStars } from '../../data/skyCultures';
import type { StarFrame } from '../../sky/starFrame';
import { createStore } from '../../state/store';
import { defaultViewState, type ViewState } from '../../state/viewState';
import { takeStar } from '../../ui/starArrival';
import { starPicker, visitableStars } from './starPicker';

const sky = await loadSky('/sky', () => Promise.resolve(Response.json(skyData)));
const hip = await loadHipStars('/hip', () => Promise.resolve(Response.json(hipData)));
const names = await loadStarNames('/names', () => Promise.resolve(Response.json(namesData)));
const { index } = withFigureStars(sky, hip);
const stars = visitableStars(hip, index, names, sky.stars.hr);
const pollux = index.get(37826);
const spot = { x: 200, y: 340, azimuth: 15.3, altitude: 26.5 };
const frame: StarFrame = { top: 40, bottom: 480, spot: (i) => (i === pollux ? spot : null) };

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
  takeStar(document)?.release();
});

it('identifies the sky row by HIP and keeps disputed reports distinct', () => {
  expect(stars).toHaveLength(564);
  expect(stars.find((s) => s.hip === 27989)).toMatchObject({
    name: 'Betelgeuse',
    designation: 'α Ori',
    distance: 'roughly 427 ly',
    planets: '',
  });
  expect(stars.filter((s) => s.planets)).toHaveLength(117);
  expect(stars.find((s) => s.hip === 37826)).toMatchObject({
    name: 'Pollux',
    index: pollux,
    designation: 'β Gem',
    distance: '33.7 ly',
    planets: '1 planet',
  });
  expect(stars.find((s) => s.hip === 8102)?.planets).toBe('3 reported planets · All disputed');
  const changed = { ...hip, parallax: hip.parallax.map(() => 1) };
  expect(
    visitableStars(changed, index, names, sky.stars.hr).find((s) => s.hip === 37826)?.planets,
  ).toBe('');
});

it('adds isolated HR matches and skips unresolved doubles and multiple hosts', () => {
  expect(stars.find((s) => s.hip === 113357)).toMatchObject({
    index: sky.stars.hr.indexOf(8729),
    planets: '1 planet',
  });
  expect(stars.find((s) => s.hip === 71681)).toBeUndefined();
  expect(stars.find((s) => s.hip === 43587)).toBeUndefined();
  expect(new Set(stars.map((s) => s.index)).size).toBe(stars.length);
});
it('keeps every additional match on the same measured star in both catalogues', () => {
  const rows = new Map(names.stars.map(([row, id]) => [id, row]));
  for (const host of systems) rows.set(host.hip, host.index);
  for (const [id = 0, hr = 0, parallax] of extra) {
    const at = sky.stars.hr.indexOf(hr);
    const measured = nearby.stars[rows.get(id) ?? -1];
    expect(measured?.[2]).toBe(parallax);
    expect(index.has(id)).toBe(false);
    expect(Math.abs(Number(measured?.[3]) - Number(sky.stars.vmag[at]))).toBeLessThanOrEqual(0.12);
    expect(Math.abs(Number(measured?.[4]) - Number(sky.stars.bv[at]))).toBeLessThanOrEqual(0.1);
    const dec = Number(sky.stars.dec[at]);
    const dx = (Number(measured?.[0]) - Number(sky.stars.ra[at])) * Math.cos((dec * Math.PI) / 180);
    expect(Math.hypot(dx, Number(measured?.[1]) - dec) * 3600).toBeLessThanOrEqual(6);
  }
});
function setup(reached = true) {
  const store = createStore<ViewState>({ ...defaultViewState(new Date()), mode: 'sky' });
  const scene = {
    markStars: vi.fn<(draw: ((view: StarFrame) => void) | null) => void>(),
    glideTo: vi.fn(() => Promise.resolve(reached)),
    setLook: vi.fn(),
  };
  const container = document.createElement('div');
  document.body.append(container);
  const picker = starPicker(container, scene, store, stars);
  picker.show(true);
  const draw = scene.markStars.mock.calls[0]?.[0];
  if (!draw) throw new Error('missing drawing');
  draw(frame);
  const click = (selector: string) => {
    const button = container.querySelector<HTMLButtonElement>(selector);
    if (!button) throw new Error(selector);
    button.click();
  };
  click('.sky-star');
  return { container, scene, store, draw, click, picker };
}

it('closes a card with Escape or when the star moves out of sight and never invents planets', () => {
  const { container, draw, click, picker } = setup();
  const card = container.querySelector<HTMLElement>('section');
  expect(card?.style.top).toBe('46px');
  draw({ ...frame, top: 275, bottom: 400 });
  expect(card?.classList.contains('is-compact')).toBe(true);
  const touch = new Event('touchstart', { bubbles: true, cancelable: true });
  container.querySelector('.sky-star')?.dispatchEvent(touch);
  expect(touch.defaultPrevented).toBe(true);
  card?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(document.activeElement).toBe(container.querySelector('.sky-star'));
  click('.sky-star');
  draw({ ...frame, spot: () => ({ ...spot, y: 100 }) });
  expect(container.querySelectorAll('.sky-star')).toHaveLength(1);
  draw({ ...frame, spot: (i) => (i === index.get(32349) ? spot : null) });
  expect(container.querySelector('section')).toBeNull();
  click('.sky-star');
  expect(container.textContent).toContain('Sirius');
  expect(container.querySelector('.sky-visit')).not.toBeNull();
  expect(container.textContent).not.toContain('planet');
  click('.sky-star');
  expect(picker.clear()).toBe(false);
  picker.show(false);
  picker.show(false);
});

it('hands the last sky position to the viewer, keeping the original look for return', async () => {
  const { store, scene, click } = setup();
  const before = store.get();
  click('.sky-visit');
  await Promise.resolve();
  expect(store.get()).toEqual({ ...before, exo: '37826' });
  const held = takeStar(document);
  expect(held).toMatchObject({ x: 200, y: 340 });
  held?.release();
  expect(scene.setLook).toHaveBeenCalledWith(before.look);
});

it('abandons an interrupted approach or a changed moment', async () => {
  const cancelled = setup(false);
  cancelled.click('.sky-visit');
  cancelled.picker.show(false);
  const changed = setup();
  changed.click('.sky-visit');
  changed.store.set((s) => ({ ...s, time: { ...s.time } }));
  await Promise.resolve();
  expect(cancelled.store.get().exo).toBeNull();
  expect(changed.store.get().exo).toBeNull();
  expect(takeStar(document)).toBeUndefined();
});

it('skips motion when requested', () => {
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  const { scene, store, click } = setup();
  click('.sky-visit');
  expect(scene.glideTo).not.toHaveBeenCalled();
  expect(store.get().exo).toBe('37826');
});
