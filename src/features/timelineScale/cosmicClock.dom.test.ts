// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { COSMIC_END, COSMIC_MARKS, COSMIC_START } from '../../deepTime/cosmicTime';
import { createStore } from '../../state/store';
import { defaultViewState, type GlobeCamera, type ViewState } from '../../state/viewState';
import { clockWords, mountCosmicClock } from './cosmicClock';
import { ageOf } from './mapClock';

import type { scene } from './cosmicScene';
const create = vi.hoisted(() => vi.fn<typeof scene>());
vi.mock('./cosmicScene', () => ({ scene: create }));
create.mockImplementation(() => (m) => (m.t < 4 ? 'plasma' : m.t < 6 ? 'planck' : 'web'));

const NOW = new Date('2026-12-20T00:00:00Z');

/** Frames run by hand, `ms` apart. */
function frames() {
  let queue: FrameRequestCallback[] = [];
  let now = 0;
  vi.stubGlobal('requestAnimationFrame', (tick: FrameRequestCallback) => {
    queue.push(tick);
    return queue.length;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    queue = [];
  });
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  return (ms: number, count = 1) => {
    for (let i = 0; i < count; i++) {
      now += ms;
      const ticks = queue;
      queue = [];
      for (const tick of ticks) tick(now);
    }
  };
}

function setup(ageGyr: number | null = null, frame?: (camera: GlobeCamera) => void) {
  const store = createStore<ViewState>({ ...defaultViewState(NOW), ageGyr });
  const clock = mountCosmicClock(store, frame);
  document.body.replaceChildren(clock.root);
  store.subscribe((state) => {
    clock.render(state);
  });
  clock.render(store.get());
  const button = (name: string) => {
    const found = [...clock.root.querySelectorAll('button')].find(
      (b) => b.textContent === name || b.getAttribute('aria-label') === name,
    );
    if (!found) throw new Error(`No button ${name}`);
    return found;
  };
  const slider = clock.root.querySelector<HTMLInputElement>('input[type=range]');
  if (!slider) throw new Error('No slider');
  return { store, clock, button, slider };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

it('holds the age of the universe while following the magnetar flare', () => {
  const tick = frames();
  const { store, button } = setup();
  store.set((state) => ({ ...state, galaxies: 'observed' }));
  button('Play the universe').click();
  tick(200);
  const held = store.get().ageGyr;
  store.set((state) => ({ ...state, flare: 0 }));
  tick(200, 10);
  expect(store.get().ageGyr).toBe(held);
  expect(button('Play the universe')).toBeDefined();
});

it('reads today without an age in the address', () => {
  expect(ageOf({ ...defaultViewState(NOW), ageGyr: null })).toBe(COSMIC_END);
  const { slider, button } = setup();
  expect(slider.value).toBe('1000');
  expect(slider.getAttribute('aria-valuetext')).toBe('13.8 billion years: Today');
  expect(button('Today').hasAttribute('data-current')).toBe(true);
});

it('goes to a mark, with its cited note, and back to today without an age', () => {
  const { store, button, clock } = setup();
  button('Sun forms').click();
  expect(store.get().ageGyr).toBe(9.219);
  expect(clock.root.querySelector('.cosmic-about a')?.textContent).toMatch(/^Connelly/);
  expect(button('Sun forms').hasAttribute('data-current')).toBe(true);
  button('Today').click();
  expect(store.get().ageGyr).toBeNull();
});

it('plays from the hot Big Bang, passes the oldest light and stops at today', () => {
  const tick = frames();
  const { store, button } = setup();
  button('Play the universe').click();
  expect(store.get().ageGyr).toBeCloseTo(COSMIC_START, 6);
  expect(store.get().epoch).toBe('electroweak');
  tick(250, 17);
  expect(store.get().epoch).toBeNull();
  const early = store.get().ageGyr ?? NaN;
  expect(early).toBeGreaterThan(COSMIC_START);
  button('Pause').click();
  tick(50, 4);
  expect(store.get().ageGyr).toBe(early);
  button('Play the universe').click();
  tick(1000, 36);
  expect(store.get().camera.distance).toBe(2.6e20);
  expect(store.get().ageGyr).toBeNull();
  expect(button('Play the universe')).toBeTruthy();
});

it('tracks actual camera distance through the pullback and gives the map its final frame', async () => {
  const tick = frames();
  const frame = vi.fn<(camera: GlobeCamera) => void>();
  const { store, button, clock, slider } = setup(null, frame);
  const dialog = clock.root.querySelector('dialog');
  const text = (selector: string) => dialog?.querySelector(selector)?.textContent;
  button('Big Bang').click();
  await vi.dynamicImportSettled();
  button('Pull back').click();
  const start = store.get().camera;
  expect(slider.value).toBe('750');
  expect(text('.cosmic-pair')).toContain('48.2 million');
  expect(text('.cosmic-measure')).toContain('482 million');
  expect(store.get().ageGyr).toBeNull();
  button('Play the universe').click();
  tick(500, 8);
  button('Pause').click();
  const paused = store.get().camera;
  expect(paused.distance).toBeGreaterThan(start.distance * 10);
  expect(paused.distance).toBeLessThan(2.6e20);
  expect(paused.target).toEqual(start.target);
  expect(dialog?.querySelector('.cosmic-field[hidden]')).toBeTruthy();
  expect(dialog?.querySelector('.cosmic-ring:not([hidden])')).toBeTruthy();
  button('Spacing').click();
  expect(dialog?.querySelector('.cosmic-rings[hidden]')).toBeTruthy();
  button('Spacing').click();
  window.dispatchEvent(new Event('resize'));
  tick(2000);
  expect(store.get().camera).toEqual(paused);
  slider.value = '820';
  slider.dispatchEvent(new Event('input'));
  expect(text('.cosmic-credit')).toContain('Scale comparison');
  expect(store.get().camera.distance).toBeLessThan(paused.distance);
  button('Acceleration').click();
  expect(dialog?.querySelector('.cosmic-field[hidden]')).toBeNull();
  expect(dialog?.querySelector('.cosmic-rings[hidden]')).toBeTruthy();
  button('Pull back').click();
  button('Play the universe').click();
  tick(500, 18);
  expect(text('.cosmic-measure')).toContain('92.4 billion');
  expect(frame).toHaveBeenLastCalledWith({ ...start, distance: 2.6e20 });
  frame.mockClear();
  tick(500, 2);
  expect(frame).not.toHaveBeenCalled();
  expect(dialog?.open).toBe(false);
  expect(store.get()).toMatchObject({
    camera: { ...start, distance: 2.6e20 },
    ageGyr: null,
    epoch: null,
  });
});

it('holds only during a drag, including at the survey handoff, and honours a manual pause', () => {
  const tick = frames();
  const { store, clock, button, slider } = setup();
  button('Big Bang').click();
  button('Pull back').click();
  const route = clock.root.querySelector<HTMLElement>('.cosmic-route');
  if (!route) throw new Error('missing pullback control');
  Object.defineProperty(route, 'setPointerCapture', { value: vi.fn() });
  const point = (type: string, clientX = 100) =>
    route.dispatchEvent(new PointerEvent(type, { clientX, pointerId: 1, button: 0 }));
  const key = (key: string) => route.dispatchEvent(new KeyboardEvent('keydown', { key }));
  const before = store.get().camera.target;
  button('Play the universe').click();
  point('pointerdown');
  point('pointermove', 145);
  expect(store.get().camera.target.longitude).not.toBe(before.longitude);
  tick(500, 4);
  expect(slider.value).toBe('750');
  point('pointerup', 145);
  tick(200);
  expect(slider.value).toBe('755');
  key('-');
  expect(Number(slider.value)).toBeGreaterThan(755);
  key('Home');
  expect(slider.value).toBe('750');
  expect(store.get().camera.target).toEqual(before);
  point('pointerdown');
  point('pointercancel');
  tick(200);
  expect(slider.value).toBe('755');
  point('pointerdown');
  button('Pause').click();
  point('pointerup');
  tick(500);
  point('pointerdown');
  point('pointerup');
  tick(500);
  expect(slider.value).toBe('755');
  button('Exit').click();
});

it('runs over the map with a light followed, as much time in every second', () => {
  const tick = frames();
  const { store, clock, button, slider } = setup(7);
  store.set((state) => ({ ...state, cosmos: '3c-273' }));
  // The later ages, when it is under way, have more of the axis.
  expect(Number(slider.value)).toBeCloseTo(1000 * Math.sqrt(7 / 13.786), -1);
  button('Play the universe').click();
  expect(clock.root.querySelector('dialog[open]')).toBeNull();
  const from = store.get().ageGyr ?? NaN;
  expect(from).toBeCloseTo(7, 2);
  tick(40, 50);
  expect((store.get().ageGyr ?? NaN) - from).toBeCloseTo(1.2, 1);
  tick(40, 50);
  expect((store.get().ageGyr ?? NaN) - from).toBeCloseTo(2.4, 1);
  tick(40, 200);
  expect(store.get().ageGyr).toBeNull();
  // From today it starts over.
  button('Play the universe').click();
  expect(store.get().ageGyr).toBeCloseTo(COSMIC_START, 6);
  button('Pause').click();
  slider.value = '500';
  slider.dispatchEvent(new Event('input'));
  expect(store.get().ageGyr).toBeCloseTo(13.786 / 4, 1);
  slider.value = '1000';
  slider.dispatchEvent(new Event('input'));
  expect(store.get().ageGyr).toBeNull();
});

it('moves the age with the slider, stopping play', () => {
  const tick = frames();
  const { store, button, slider } = setup();
  button('Play the universe').click();
  slider.value = '0';
  slider.dispatchEvent(new Event('input'));
  expect(store.get().ageGyr).toBeCloseTo(COSMIC_START, 6);
  tick(50, 4);
  expect(store.get().ageGyr).toBeCloseTo(COSMIC_START, 6);
  button('Exit').click();
});

it('steps from mark to mark without motion, and after today begins again', () => {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  vi.spyOn(window, 'matchMedia').mockReturnValue(media);
  vi.spyOn(media, 'matches', 'get').mockReturnValue(true);
  const { store, button } = setup();
  button('What we observe').click();
  button('Oldest light').click();
  button('Play the universe').click();
  expect(store.get().ageGyr).toBe(0.2829);
  button('Play the universe').click();
  expect(store.get().ageGyr).toBe(Number((COSMIC_MARKS[2]?.ageGyr ?? 0).toPrecision(4)));
  button('Today').click();
  button('Play the universe').click();
  expect(store.get().ageGyr).toBe(Number(COSMIC_START.toPrecision(4)));
});

it('folds its marks behind a button, and opens them', () => {
  const { clock, button } = setup();
  return Promise.resolve().then(() => {
    expect(clock.root.dataset['fold']).toBe('folded');
    button('Moments and sources').click();
    expect(clock.root.dataset['fold']).toBe('open');
    expect(button('Hide moments and sources').getAttribute('aria-expanded')).toBe('true');
  });
});

it('on a phone folds its moments behind whoever goes into the story, and keeps the focus (#2336)', async () => {
  const media = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
  vi.spyOn(window, 'matchMedia').mockReturnValue(media as unknown as MediaQueryList);
  const { clock, button } = setup();
  await Promise.resolve();
  const moments = button('Moments and sources');
  moments.click();
  button('Webb galaxies').click();
  expect(clock.root.dataset['fold']).toBe('folded');
  expect(moments.getAttribute('aria-label')).toBe('Moments and sources');
  clock.stop();
});

it('on a wide screen leaves its moments open for whoever goes into the story', async () => {
  const { clock, button } = setup();
  await Promise.resolve();
  button('Moments and sources').click();
  button('Webb galaxies').click();
  expect(clock.root.dataset['fold']).toBe('open');
  clock.stop();
});

it('stops when asked, and asking again changes nothing', () => {
  frames();
  const { clock, button } = setup();
  button('Play the universe').click();
  clock.stop();
  clock.stop();
  expect(button('Play the universe')).toBeTruthy();
});

it('says what the sphere of the oldest light is, and how much closer the young universe is seen (#1951)', () => {
  const { clock, button } = setup();
  const sphere = clock.root.querySelector('.cosmic-light');
  const closer = clock.root.querySelector<HTMLElement>('.cosmic-closer');
  expect(sphere?.textContent).toMatch(/microwaves at 2\.7255 kelvin/);
  expect(closer?.hidden).toBe(true);
  button('Oldest light').click();
  expect(sphere?.textContent).toMatch(/filled with this glow, at about/);
  expect(sphere?.querySelector('a')?.textContent).toBe('ESA/Planck and the Planck Collaboration');
  expect(closer?.hidden).toBe(false);
  expect(closer?.textContent).toMatch(/^Seen \d+ times closer/);
});

it('shows the galaxies as we observe them, and back as they formed, keeping it in the state (#1953)', () => {
  const { store, clock, button } = setup(3);
  const toggle = button('What we observe');
  const note = clock.root.querySelector<HTMLElement>('.cosmic-observed-note');
  expect(toggle.getAttribute('aria-pressed')).toBe('false');
  expect(note?.hidden).toBe(true);
  toggle.click();
  expect(store.get().galaxies).toBe('observed');
  expect(toggle.getAttribute('aria-pressed')).toBe('true');
  expect(note?.hidden).toBe(false);
  expect(note?.textContent).toContain('billion light-years away today');
  toggle.click();
  expect(store.get().galaxies).toBe('formed');
  expect(note?.hidden).toBe(true);
});

it('goes before the oldest light to a modelled stage, and leaves it when the clock moves (#1954)', () => {
  const { store, clock, button, slider } = setup(3);
  const before = clock.root.querySelector<HTMLDetailsElement>('.cosmic-before');
  const about = clock.root.querySelector<HTMLElement>('.cosmic-stage-about');
  expect(before?.open).toBe(false);
  expect(clock.root.querySelector('.cosmic-modelled')?.textContent).toContain('Modelled, not seen');
  expect(clockWords(store.get())).toBe('3.0 billion years');
  button('First nuclei').click();
  expect(store.get()).toMatchObject({
    epoch: 'nuclei',
    ageGyr: Number(COSMIC_START.toPrecision(4)),
  });
  expect(before?.open).toBe(true);
  expect(button('First nuclei').getAttribute('aria-pressed')).toBe('true');
  expect(about?.textContent).toContain('0.245 ± 0.003');
  expect(clockWords(store.get())).toBe('About 3 minutes');
  // Picking it again leaves it, at the oldest light.
  button('First nuclei').click();
  expect(store.get().epoch).toBeNull();
  expect(about?.hidden).toBe(true);
  button('Inflation').click();
  expect(about?.textContent).toContain('depends on the model');
  slider.value = '500';
  slider.dispatchEvent(new Event('input', { bubbles: true }));
  expect(store.get().epoch).toBeNull();
  expect(button('Inflation').getAttribute('aria-pressed')).toBe('false');
});

it('says what today’s galaxies are while they come in as formed (#1986)', () => {
  const { clock, button } = setup(1);
  const note = clock.root.querySelector<HTMLElement>('.cosmic-observed-note');
  expect(note?.hidden).toBe(false);
  expect(note?.textContent).toContain('not to show them forming');
  button('What we observe').click();
  expect(note?.textContent).toContain('billion light-years away today');
  button('What we observe').click();
  button('Today').click();
  expect(note?.hidden).toBe(true);
});

it('pauses for the sources, visits a Webb landmark and resumes from the same chapter', async () => {
  const tick = frames();
  const { clock, button, store, slider } = setup();
  const dialog = clock.root.querySelector('dialog');
  if (!dialog) throw new Error('Missing dialog');
  const press = (label: string) => {
    const b = [...dialog.querySelectorAll<HTMLElement>('button, summary')].find(
      (b) => b.textContent === label || b.getAttribute('aria-label') === label,
    );
    if (!b) throw new Error(label);
    b.click();
  };
  button('Play the universe').click();
  await vi.dynamicImportSettled();
  const corner = dialog.querySelector<HTMLElement>('.cosmic-notes');
  expect(corner?.textContent).not.toContain('CAMB');
  press('Sources and credits');
  expect(corner?.querySelector('details')?.open).toBe(true);
  expect(dialog.textContent).toContain('CAMB');
  expect(dialog.textContent).toContain('NASA');
  tick(1000);
  expect(slider.value).toBe('0');
  press('Sources and credits');
  expect(corner?.textContent).not.toContain('CAMB');
  press('Early galaxies');
  press('About MoM-z14');
  expect(dialog.querySelector('figcaption')?.textContent).toContain('Naidu');
  press('JADES-GS-z14-0');
  expect(dialog.open).toBe(false);
  expect(store.get()).toMatchObject({ cosmos: 'webb-jades-gs-z14-0', ageGyr: null });
  button('Back to timeline').click();
  expect(slider.value).toBe('325');
  press('About MoM-z14');
  press('Follow its light');
  expect(store.get()).toMatchObject({ cosmos: 'mom-z14', ageGyr: 0.283 });
  // The clock's own way to them goes to the farthest, where it is, and not into the story.
  button('Webb galaxies').click();
  expect(dialog.open).toBe(false);
  expect(store.get()).toMatchObject({ cosmos: 'webb-mom-z14', ageGyr: null });
  button('Back to timeline').click();
  expect(slider.value).toBe('325');
  press('Today');
  expect(store.get()).toMatchObject({ cosmos: null, epoch: null, ageGyr: null });
});

it('steps through the story with reduced motion and returns the transport on Escape', () => {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  vi.spyOn(window, 'matchMedia').mockReturnValue(media);
  vi.spyOn(media, 'matches', 'get').mockReturnValue(true);
  const { store, clock, button } = setup();
  button('Big Bang').click();
  button('Next chapter').click();
  expect(store.get().epoch).toBeNull();
  button('Next chapter').click();
  expect(store.get().ageGyr).toBe(0.02);
  clock.root.querySelector('dialog')?.dispatchEvent(new Event('cancel', { cancelable: true }));
  expect(button('Play the universe')).toBeTruthy();
  expect(clock.root.querySelector('dialog')?.open).toBe(false);
});

it('keeps the original map playback in observation mode', () => {
  const tick = frames();
  const { button, store } = setup();
  button('What we observe').click();
  button('Play the universe').click();
  tick(1000);
  expect(store.get().ageGyr).toBeGreaterThan(COSMIC_START);
  button('Pause').click();
  button('Play the universe').click();
  tick(40000);
  expect(store.get().ageGyr).toBeNull();
});

it('resumes from a shared age, pauses on a hidden tab and releases listeners when leaving history', async () => {
  const tick = frames();
  const { clock, button, slider, store } = setup(2.3);
  const visibility = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  button('Play the universe').click();
  await vi.dynamicImportSettled();
  expect(slider.value).toBe('500');
  document.dispatchEvent(new Event('visibilitychange'));
  tick(50, 2);
  expect(Number(slider.value)).toBeGreaterThan(500);
  visibility.mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  const pausedAt = slider.value;
  expect(store.get().ageGyr).toBeGreaterThan(2.3);
  tick(500);
  expect(slider.value).toBe(pausedAt);
  clock.root.querySelector<HTMLElement>('.cosmic-notes summary')?.click();
  const sources = clock.root.querySelector('.cosmic-notes');
  expect(sources?.textContent).toContain('Planck');
  expect(sources?.querySelector('a[href="https://doi.org/10.1086/309179"]')).toBeTruthy();
  // Back past the whole of the story.
  history.replaceState(null, '');
  window.dispatchEvent(new Event('popstate'));
  expect(clock.root.querySelector('dialog[open]')).toBeNull();
  expect(button('Play the universe')).toBeTruthy();
});

it('keeps attribution tied to the displayed layer, including failed loading and stale notifications', async () => {
  const { button, slider, clock } = setup();
  let repaint: (() => void) | undefined;
  create.mockImplementationOnce((_, refresh) => {
    repaint = refresh;
    return (m) => (m.t < 4 ? 'plasma' : m.t < 6 ? 'planck' : 'unavailable');
  });
  const caption = () => clock.root.querySelector('.cosmic-credit')?.textContent;
  button('Big Bang').click();
  await vi.dynamicImportSettled();
  expect(caption()).toContain('Illustration');
  for (const [value, expected] of [
    ['100', 'ESA/Planck'],
    ['500', 'unavailable'],
  ] as const) {
    slider.value = value;
    slider.dispatchEvent(new Event('input'));
    expect(caption()).toContain(expected);
  }
  button('Exit').click();
  repaint?.();
  expect(clock.root.querySelector('dialog[open]')).toBeNull();
});

it('opens one 3D explorer per visit, including a quick exit while it loads', async () => {
  vi.stubGlobal('WebGL2RenderingContext', vi.fn());
  const { clock, button } = setup();
  const volumes = () => clock.root.querySelectorAll('.web-volume');
  button('Big Bang').click();
  button('Exit').click();
  button('Big Bang').click();
  await vi.dynamicImportSettled();
  expect(volumes()).toHaveLength(1);
  expect(button('Follow space').closest('.web-tools')?.hasAttribute('hidden')).toBe(true);
  button('Exit').click();
  expect(volumes()).toHaveLength(0);
});

it('recovers after an unavailable scene and starts a fresh story from a shared Webb target', async () => {
  const { clock, button, store, slider } = setup();
  create.mockImplementationOnce(() => {
    throw new Error('canvas unavailable');
  });
  button('Big Bang').click();
  await vi.dynamicImportSettled();
  expect(clock.root.querySelector('.cosmic-credit')?.textContent).toContain('Scene unavailable');
  button('Exit').click();
  store.set({ ...store.get(), cosmos: 'webb-jades-gs-z14-0', ageGyr: null, epoch: null });
  expect(button('Back to timeline').hidden).toBe(false);
  button('Back to timeline').click();
  expect(slider.value).toBe('325');
  expect(store.get().cosmos).toBeNull();
  await vi.dynamicImportSettled();
  expect(clock.root.querySelector('.cosmic-credit')?.textContent).toContain('Simulated matter');
  button('Exit').click();
});

it('keeps the image credit, original and both routes if the local Webb JPEG is missing', () => {
  const { button, clock } = setup();
  button('Big Bang').click();
  button('Early galaxies').click();
  clock.root.querySelector<HTMLButtonElement>('.thing-put')?.click();
  const figure = clock.root.querySelector('figure');
  figure?.querySelector('img')?.dispatchEvent(new Event('error'));
  expect(figure?.textContent).toContain('Open the image at ESA/Webb');
  expect(figure?.querySelector('a')?.href).toBe('https://esawebb.org/images/weic2603a/');
  expect(figure?.querySelector('figcaption')?.textContent).toContain('NASA, ESA, CSA, STScI');
  expect(button('Follow its light').disabled).toBe(false);
  expect(button('Find in 3D').disabled).toBe(false);
  clock.stop();
});
