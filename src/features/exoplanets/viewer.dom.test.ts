// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import type * as Three from 'three';
import nearby from '../../../public/data/nearby-stars.json';
import { holdStar } from '../../ui/starArrival';
import { createStore } from '../../state/store';
import { defaultViewState, type ViewState } from '../../state/viewState';
import { references, systems } from './catalogue';
import type { HipRow } from './profile';
import { facts } from './evidence';
import { mountExoplanets } from './index';

// Keep the actual three.js geometry, controls and projection. Only replace the GPU.
const gpu = vi.hoisted(() => ({ draw: vi.fn<(scene: Three.Scene) => void>(), release: vi.fn() }));
vi.mock('three', async (original) => ({
  ...(await original<typeof Three>()),
  WebGLRenderer: class {
    domElement = document.createElement('canvas');
    setSize = vi.fn();
    setPixelRatio = vi.fn();
    render = gpu.draw;
    dispose = vi.fn();
    forceContextLoss = gpu.release;
  },
}));

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

function visit(data: unknown) {
  const store = createStore(defaultViewState(new Date()));
  const part = mountExoplanets({
    store,
    base: '/',
    // Only the nearby-star request uses this catalogue. Validating every star
    // against the unrelated names and depths schemas dominated the playback test.
    fetchJson: (url) =>
      Promise.resolve(
        url.endsWith('nearby-stars.json')
          ? Response.json(data)
          : new Response(null, { status: 404 }),
      ),
  });
  document.body.append(...part.elements);
  const stage = document.querySelector('dialog');
  if (!stage) throw new Error('Missing stage');
  store.subscribe(part.render);
  part.render(store.get());
  // The page has a note of its own for a tapped word: this window's comes only with a visit.
  expect(stage.querySelector('.term-tip')).toBeNull();
  part.open();
  expect(stage.querySelector('.term-tip')).not.toBeNull();
  expect(part.watches(store.get())).toEqual(['7599', store.get().time]);
  function show(exo: string) {
    store.set((s) => ({ ...s, exo }));
  }
  return { stage, store, show };
}

it('navigates between hosts and worlds, moves the clock and releases the scene on exit', async () => {
  const frames = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
  const tick = () =>
    frames.mock.calls.at(-1)?.[0](performance.now() + frames.mock.calls.length * 100);
  const { stage, store, show } = visit(nearby);
  await vi.waitFor(() => {
    expect(stage.querySelectorAll('.exo-marker')).toHaveLength(6);
  }, 5000);
  const input = stage.querySelector<HTMLInputElement>('input[type=search]');
  const select = stage.querySelector('select');
  const slider = stage.querySelector<HTMLInputElement>('.exo-clock input');
  const labels = stage.querySelector<HTMLElement>('.exo-labels');
  if (!input || !select || !slider || !labels) throw new Error('Missing controls');
  Object.defineProperties(labels, { clientWidth: { value: 800 }, clientHeight: { value: 500 } });
  tick();
  expect(gpu.draw).toHaveBeenCalled();
  const star = stage.querySelector<HTMLButtonElement>('.exo-host');
  star?.focus();
  star?.click();
  tick();
  expect(document.activeElement).toBe(stage.querySelector('nav [aria-pressed=true]'));
  expect(store.get().exo).toBe('7599~star');
  expect(stage.textContent).toContain('5911 K');
  expect(stage.textContent).toContain('1.109 × Sun');
  expect(stage.textContent).toContain('1.06 solar masses');
  expect(stage.textContent).toContain('1,540,000 km');
  expect(labels.hidden).toBe(true);
  stage.querySelector<HTMLButtonElement>('nav button')?.click();
  tick();
  stage.querySelector<HTMLButtonElement>('.exo-marker')?.click();
  tick();
  expect(labels.hidden).toBe(true);
  expect(store.get().exo).toMatch(/^7599~/);
  stage.querySelector<HTMLButtonElement>('nav button')?.click();
  stage.querySelector<HTMLInputElement>('input[type=checkbox]')?.click();
  expect(stage.textContent).toContain('Linear orbital scale');
  function search(value: string) {
    if (!input) throw new Error('No search box');
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
  }
  search('no such planet');
  expect(select.disabled).toBe(true);
  show('1475');
  expect(stage.textContent).toContain('2 companions · 1 disputed');
  expect(stage.querySelector('nav')?.textContent).toContain('GJ 15 A b · Disputed');
  expect(stage.querySelector('nav')?.textContent).not.toContain('GJ 15 A c · Disputed');
  search('55 Cnc e');
  expect(store.get().exo).toBe('43587~55 Cnc e');
  expect(stage.textContent).toContain('NASA record for 55 Cnc e');
  slider.value = '5000';
  slider.dispatchEvent(new Event('input'));
  expect(stage.querySelector('output')?.textContent).not.toBe('+0.00 days');
  stage.querySelector<HTMLButtonElement>('.exo-clock button:last-child')?.click();
  expect(slider.value).toBe('0');
  stage.querySelector<HTMLButtonElement>('.exo-clock button')?.click();
  tick();
  expect(slider.value).not.toBe('0');
  const toggle = stage.querySelector<HTMLButtonElement>('.exo-fold');
  const credits = stage.querySelector('details');
  if (!toggle || !credits) throw new Error('Missing evidence');
  credits.open = true;
  const before = slider.value;
  toggle.click();
  expect(toggle.textContent).toBe('Show details');
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(slider.value).toBe(before);
  tick();
  expect(slider.value).not.toBe(before);
  toggle.click();
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  expect(stage.querySelector('details')?.open).toBe(true);
  const link = stage.querySelector<HTMLAnchorElement>('.exo-discovery');
  expect(link?.target).toBe('_blank');
  link?.addEventListener('click', (event) => {
    event.preventDefault();
  });
  link?.click();
  const held = slider.value;
  tick();
  expect(slider.value).toBe(held);
  expect(stage.querySelector('.exo-clock button')?.textContent).toBe('Play');
  const system = stage.querySelector<HTMLButtonElement>('nav button');
  system?.focus();
  system?.click();
  expect(document.activeElement).toBe(stage.querySelector('nav button'));
  search('HD 10180');
  select.value = '43587';
  select.dispatchEvent(new Event('change'));
  expect(store.get().exo).toBe('43587');
  show('43587');
  show('unknown');
  expect(stage.textContent).toContain('No matching host');
  stage.dispatchEvent(new KeyboardEvent('keydown'));
  stage.dispatchEvent(new Event('cancel'));
  expect(store.get().exo).toBeNull();
  expect(stage.open).toBe(false);
  expect(stage.querySelector('.term-tip')).toBeNull();
  expect(gpu.release).toHaveBeenCalledOnce();
}, 15000);

it('lets the reader leave after a missing catalogue', async () => {
  const { stage } = visit({});
  await vi.waitFor(() => {
    expect(stage.textContent).toContain('Could not open');
  });
  stage.querySelector('button')?.click();
  expect(stage.open).toBe(false);
});

it('keeps discovery records, uncertain detections and missing periods visible', () => {
  for (const system of systems) {
    for (const planet of system.planets) {
      if (
        !planet.disputed &&
        planet.period !== null &&
        planet.name !== 'HIP 66074 b' &&
        !planet.binary
      )
        continue;
      const row = nearby.stars[system.index];
      if (!row) throw new Error('Missing Hipparcos row');
      const card = facts(system, planet, row as HipRow);
      expect(card.textContent).toContain('NASA record for ' + planet.name);
      if (planet.period === null) expect(card.textContent).toContain('marker stays fixed');
      if (planet.disputed) expect(card.textContent).toContain('controversial');
      if (planet.binary) expect(card.textContent).toContain('stellar pair');
      if (planet.name === 'HIP 66074 b') expect(card.textContent).toContain('spurious');
    }
  }
});

it('stops playback when the next companion lacks a period and preserves its evidence', async () => {
  const { stage, show, store } = visit(nearby);
  await vi.waitFor(() => {
    expect(stage.querySelector('nav')).not.toBeNull();
  }, 5000);
  const play = stage.querySelector<HTMLButtonElement>('.exo-clock button');
  play?.click();
  expect(play?.textContent).toBe('Pause');
  play?.click();
  expect(play?.textContent).toBe('Play');
  play?.click();
  show('30034');
  expect(stage.textContent).toContain('1 companion');
  expect(stage.textContent).toContain('The marker stays fixed');
  expect(play?.disabled).toBe(true);
  stage.querySelector<HTMLButtonElement>('nav button:last-child')?.click();
  expect(store.get().exo).toBe('30034~AB Pic b');
  expect(stage.textContent).toContain('Unknown eccentricity');
  expect(play?.textContent).toBe('Play');
  expect(play?.disabled).toBe(true);
  show('21547~51 Eri b');
  expect(play?.disabled).toBe(false);
  expect(stage.querySelector('dl')?.textContent).not.toContain('Jupiter masses');
  show('1419~HD 1397 b');
  expect(stage.querySelector('dl')?.textContent).toContain('1228.3 K');
  stage.querySelector('button')?.click();
}, 15000);

it('ignores a catalogue arriving after the reader has left', async () => {
  const { stage } = visit(nearby);
  stage.querySelector('button')?.click();
  await vi.dynamicImportSettled();
  expect(stage.open).toBe(false);
  expect(stage.querySelector('canvas')).toBeNull();
});

/** A reader who asked for less motion: every glide lands at once. */
function lessMotion() {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) =>
      ({
        matches: query.includes('reduced-motion'),
        addEventListener: vi.fn(),
      }) as unknown as MediaQueryList,
  );
}

it('keeps enlarged planets separate as Kepler-444 plays through close approaches', async () => {
  const frames = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
  const { stage, store } = visit(nearby);
  const { time } = defaultViewState(new Date('2026-12-31T06:16Z'));
  store.set((state) => ({ ...state, exo: '94931', time }));
  await vi.waitFor(() => {
    expect(stage.querySelectorAll('.exo-marker')).toHaveLength(5);
  }, 5000);
  const slider = stage.querySelector<HTMLInputElement>('.exo-clock input');
  if (!slider) throw new Error('Missing clock');
  // b and f at +4.26 days, then d and e passing much closer, then back again.
  for (const value of ['4374', '6270', '4374']) {
    slider.value = value;
    slider.dispatchEvent(new Event('input'));
    frames.mock.calls.at(-1)?.[0](performance.now() + frames.mock.calls.length * 100);
    const root = gpu.draw.mock.lastCall?.[0].children.find((node) => node.type === 'Group');
    const planets = root?.children.filter(
      (node) => node.type === 'Mesh' && node.position.length() > 0,
    );
    if (!planets) throw new Error('Missing planets');
    expect(planets).toHaveLength(5);
    for (const [index, planet] of planets.entries()) {
      expect(planet.scale.x).toBeGreaterThan(0);
      for (const other of planets.slice(0, index)) {
        expect(planet.position.distanceTo(other.position)).toBeGreaterThan(
          planet.scale.x + other.scale.x,
        );
      }
    }
  }
  stage.querySelector('button')?.click();
});

it('says how far off the reader is, on the ruler every view in space has', async () => {
  lessMotion();
  const frames = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
  const { stage, show } = visit(nearby);
  await vi.waitFor(() => {
    expect(stage.querySelector('nav')).not.toBeNull();
  }, 5000);
  const tick = () =>
    frames.mock.calls.at(-1)?.[0](performance.now() + frames.mock.calls.length * 100);
  const reading = stage.querySelector<HTMLElement>('.zoom-reading');
  const slider = stage.querySelector<HTMLInputElement>('.zoom-slider');
  if (!reading || !slider) throw new Error('No ruler');
  const press = (name: string) => {
    const buttons = [...stage.querySelectorAll<HTMLButtonElement>('.zoom-rail button')];
    const pressed = buttons.find((b) =>
      [b.textContent, b.getAttribute('aria-label')].includes(name),
    );
    if (!pressed) throw new Error(name);
    pressed.click();
    tick();
  };
  tick();
  // The outermost planet h reaches 3.381 × 1.095 AU, seen from 3.65 times that far.
  expect(reading.textContent).toBe('14 AU');
  expect(slider.getAttribute('aria-valuetext')).toBe('14 AU from HD 10180');
  press('c');
  expect(reading.textContent).toBe('0.2 AU');
  expect(reading.title).toContain('closer together');
  expect(reading.title).toContain('from the Earth to the Sun');
  press('Zoom in');
  press('Zoom in');
  expect(reading.textContent).toMatch(/^\d,\d00,000 km$/);
  press('HD 10180');
  expect(reading.textContent).toBe('2,800,000 km');
  // To scale, the same planet is seen from the same distance
  stage.querySelector<HTMLInputElement>('.exo-hint input')?.click();
  press('c');
  expect(reading.textContent).toBe('0.2 AU');
  // The end of the ruler stays in the view, under the knob; one more press leaves
  slider.value = '1000';
  slider.dispatchEvent(new Event('input'));
  tick();
  expect(stage.open).toBe(true);
  show('43587~55 Cnc e');
  tick();
  expect(reading.textContent).toBe('44,000 km');
  expect(reading.title).toContain('23,900 km across');
  reading.click();
  expect(stage.querySelector('.term-tip')?.textContent).toContain('55 Cnc e');
  show('7599~HD 10180 c');
  tick();
  expect(reading.textContent).toBe('Size unknown');
  expect(slider.getAttribute('aria-valuetext')).toBe('Size unknown');
  expect(reading.title).toContain('no width for HD 10180 c');
  stage.querySelector('button')?.click();
}, 15000);

it('zooms out from the planet to its system and then restores the nearby star view', async () => {
  lessMotion();
  const frames = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
  const { stage, store, show } = visit(nearby);
  await vi.waitFor(() => {
    expect(stage.querySelector('nav')).not.toBeNull();
  }, 5000);
  const camera = { ...store.get().camera, distance: 7.12e11 };
  store.set((state) => ({ ...state, camera }));
  show('7599~HD 10180 c');
  const out = stage.querySelector<HTMLButtonElement>('[aria-label="Zoom out"]');
  const frame = () =>
    frames.mock.calls.at(-1)?.[0](performance.now() + frames.mock.calls.length * 100);
  function leave() {
    for (let i = 0; i < 4 && stage.open; i++) {
      out?.click();
      frame();
      frame();
    }
  }
  // From a planet the stop at the end names where it leads
  frame();
  const system = [...stage.querySelectorAll<HTMLButtonElement>('.zoom-stop')].at(-1);
  expect(system?.textContent).toBe('Its system');
  system?.click();
  frame();
  expect(store.get().exo).toBe('7599');
  expect(stage.querySelector('h2')?.textContent).toBe('HD 10180');
  frame();
  leave();
  expect(stage.open).toBe(false);
  expect(store.get().exo).toBeNull();
  expect(store.get().camera).toEqual(camera);
}, 15000);

it('holds the flight until the new scene has painted and clears it on early exit', async () => {
  const release = vi.fn();
  holdStar(document, { x: 100, y: 80, release });
  const { stage } = visit(nearby);
  expect(stage.classList.contains('approaching')).toBe(true);
  expect(release).not.toHaveBeenCalled();
  await vi.waitFor(() => {
    expect(stage.querySelector('canvas')).not.toBeNull();
    expect(stage.classList.contains('approaching')).toBe(false);
  }, 5000);
  expect(stage.style.getPropertyValue('--from-star-x')).toBe('100px');
  stage.dispatchEvent(new Event('cancel'));
  expect(release).toHaveBeenCalledOnce();
  expect(stage.classList.contains('arriving')).toBe(false);
}, 15000);

it('reveals the error instead of keeping the failed visit invisible', async () => {
  const release = vi.fn();
  holdStar(document, { x: 0, y: 0, release });
  const { stage } = visit({});
  await vi.waitFor(() => {
    expect(stage.textContent).toContain('Could not open');
  });
  expect(release).toHaveBeenCalledOnce();
  expect(stage.classList.contains('approaching')).toBe(false);
  stage.dispatchEvent(new Event('cancel'));
});

it('renders sourced cards for the complete catalogue without missing-value placeholders', () => {
  for (const system of systems) {
    const row = nearby.stars[system.index] as HipRow;
    for (const body of ['star' as const, ...system.planets]) {
      const card = facts(system, body, row);
      const name = body === 'star' ? system.name : body.name;
      expect(card.querySelector('h2')?.textContent).toBe(name);
      expect(card.textContent).not.toMatch(/NaN|Infinity|undefined|null/);
      expect(card.textContent).toContain(body === 'star' ? 'Parallax' : 'Discovery · ' + body.year);
      const discovery = card.querySelector('.exo-discovery');
      if (body === 'star') expect(discovery).toBeNull();
      else {
        const ref = references[body.discovery];
        expect(discovery?.textContent).toContain(ref?.[0]);
        expect(discovery?.getAttribute('href')).toBe(ref?.[1]);
      }
      expect(card.querySelector('details a')?.getAttribute('href')).toMatch(/^https:/);
    }
  }
}, 15000);

it('shows a star without a listed system without inventing a planet, radius or orbital period', async () => {
  const store = createStore<ViewState>({
    ...defaultViewState(new Date()),
    mode: 'sky',
    exo: '32349~star',
  });
  const part = mountExoplanets({
    store,
    base: '/',
    fetchJson: async (url) =>
      Response.json(
        url.includes('star-names')
          ? (await import('../../../public/data/star-names.json')).default
          : nearby,
      ),
  });
  document.body.append(...part.elements);
  const stage = document.querySelector('dialog');
  if (!stage) throw new Error('No stage');
  store.subscribe(part.render);
  const release = vi.fn();
  holdStar(document, { x: 10, y: 50, release });
  part.render(store.get());
  await vi.waitFor(() => {
    expect(stage.querySelector('h2')?.textContent).toBe('Sirius');
  }, 5000);
  expect(stage.querySelector('nav')?.hidden).toBe(true);
  expect(stage.querySelector<HTMLElement>('.exo-clock')?.hidden).toBe(true);
  expect(stage.textContent).toContain('No planetary system listed here');
  expect(stage.textContent).not.toMatch(/NaN|Infinity|undefined/);
  stage.querySelector<HTMLButtonElement>('.exo-look')?.click();
  expect(store.get().exo).toBe('32349~sky');
  expect(stage.querySelector('.outlook-title')?.textContent).toContain('Sky from Sirius');
  stage.querySelector<HTMLButtonElement>('.outlook-links button')?.click();
  expect(store.get().exo).toBe('32349~star');
  store.set((s) => ({ ...s, exo: '37826~star' }));
  expect(stage.querySelector('h2')?.textContent).toBe('Pollux');
  expect(stage.querySelector('nav')?.hidden).toBe(false);
  expect(release).toHaveBeenCalledOnce();
  stage.dispatchEvent(new Event('cancel'));
}, 15000);

it('hands a constellation flight back once, including after a cancelled return', async () => {
  const store = createStore<ViewState>({
    ...defaultViewState(new Date()),
    mode: 'globe',
    constellation: 'Ori',
    exo: '7599',
  });
  const part = mountExoplanets({
    store,
    base: '/',
    fetchJson: () => Promise.resolve(Response.json(nearby)),
  });
  document.body.append(...part.elements);
  const stage = document.querySelector('dialog');
  if (!stage) throw new Error('Missing dialog');
  store.subscribe(part.render);
  const track = { draw: vi.fn(), returnToFigure: vi.fn() };
  holdStar(document, { x: 20, y: 30, track, release: vi.fn() });
  part.render(store.get());
  await vi.waitFor(() => {
    expect(track.draw).toHaveBeenCalled();
  }, 5000);
  stage.querySelector<HTMLButtonElement>('.flight-controls button:last-child')?.click();
  await vi.waitFor(() => {
    expect(stage.classList.contains('arriving')).toBe(false);
  }, 3500);
  const leave = () => {
    store.set((s) => ({ ...s, exo: null }));
  };
  leave();
  expect(stage.classList.contains('receding')).toBe(true);
  store.set((s) => ({ ...s, exo: '7599' }));
  expect(stage.classList.contains('receding')).toBe(false);
  expect(track.returnToFigure).not.toHaveBeenCalled();
  leave();
  await vi.waitFor(() => {
    expect(stage.open).toBe(false);
  }, 2500);
  expect(track.returnToFigure).toHaveBeenCalledOnce();
}, 15000);
