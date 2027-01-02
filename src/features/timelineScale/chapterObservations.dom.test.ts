// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { surveyVisit } from '../../data/observedFields';
import { createStore } from '../../state/store';
import { defaultViewState } from '../../state/viewState';
import { followsLight } from '../../state/slices/display';
import { mountCosmicClock } from './cosmicClock';
import { observations } from './chapterObservations';
import { direction, planckObservation } from './planckObservation';
import { momentAt, STOPS } from './journeyTime';

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

function button(root: HTMLElement, label: string) {
  const b = [...root.querySelectorAll('button')].find(
    (x) => x.textContent === label || x.getAttribute('aria-label') === label,
  );
  if (!b) throw Error(label);
  return b;
}

function start() {
  const store = createStore(defaultViewState(new Date('2026-12-01')));
  const clock = mountCosmicClock(store);
  document.body.replaceChildren(clock.root);
  store.subscribe((state) => {
    clock.render(state);
  });
  clock.render(store.get());
  const story = clock.root.querySelector('dialog');
  const card = story?.querySelector<HTMLElement>('.cosmic-notes');
  if (!story || !card) throw Error('missing corner');
  return {
    store,
    clock,
    story,
    card,
    outside: (label: string) => {
      button(clock.root, label).click();
    },
    press: (label: string) => {
      button(story, label).click();
    },
    see: (chapter: string) => {
      button(story, chapter).click();
      const name = card.querySelector('h3')?.textContent ?? '';
      expect(name).not.toBe('');
      // Named as the story reaches it. The rest, with its picture, comes once it is opened.
      if (card.dataset['opened'] === undefined) {
        expect(card.querySelector('figure')).toBeNull();
        button(card, 'About ' + name).click();
      }
      expect(card.dataset['opened']).toBe('observed');
      expect(card.querySelector('figure')).not.toBeNull();
      // Nothing opens over the scene.
      expect(story.querySelector('dialog')).toBeNull();
    },
  };
}

it('opens an observation at each chapter stop and keeps later evidence separate', () => {
  for (const [name, t] of STOPS) expect(momentAt(t).chapter).toBe(name);
  expect(momentAt(18)).toMatchObject({ name: 'The cosmic web', chapter: 'Cosmic web' });
  const { clock, story, outside, card, see, press, store } = start();
  outside('Big Bang');
  see('Big Bang');
  expect(card.textContent).toContain('later glow');
  press('Put away');
  see('Oldest light');
  expect(card.textContent).toContain('Planck');
  const map = card.querySelector('img');
  map?.dispatchEvent(new Event('load'));
  map?.dispatchEvent(new Event('error'));
  expect(card.textContent).toContain('Open the map archive');
  press('Put away');
  see('First stars');
  expect(card.textContent).toContain('ALMA');
  press('Find in 3D');
  expect(story.open).toBe(false);
  expect(store.get().cosmos).toBe('webb-jades-gs-z14-0');
  outside('Back to timeline');
  see('Dark ages');
  expect(card.textContent).toContain('after the dark ages');
  expect(card.textContent).toContain('12.80');
  expect(card.querySelector('img')?.src).toContain('weic2505c.jpg');
  press('Follow its light');
  expect(store.get()).toMatchObject({ cosmos: 'jades-gs-z13-1-la', ageGyr: 0.327 });
  outside('Back to timeline');
  expect(clock.root.querySelector('.cosmic-slider')?.getAttribute('aria-valuetext')).toContain(
    'dark ages',
  );
  clock.stop();
});

it('opens the filament only on demand, with the published credit even on failure', () => {
  const { outside, clock, card, press, story, store } = start();
  outside('Big Bang');
  press('Cosmic web');
  expect(story.querySelector('img')).toBeNull();
  press('About A bridge between galaxies');
  const img = card.querySelector('img');
  if (!img) throw Error('no image');
  expect(img.src).toContain('potw2504a.jpg');
  expect(card.querySelector('.cosmic-observation > p a')?.getAttribute('href')).toContain(
    's41550-024-02463-w',
  );
  press('Enlarge');
  expect(card.querySelector('[data-close]')).toBeTruthy();
  press('Fit image');
  vi.spyOn(img, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 480, 480));
  img.click();
  expect(card.querySelector('[data-close]')).toBeTruthy();
  img.dispatchEvent(new Event('error'));
  expect(card.textContent).toContain('ESO/D. Tornotti');
  expect(card.textContent).toContain('Open the image at ESO');
  press('Sloan Great Wall');
  expect(story.open).toBe(false);
  expect(store.get()).toMatchObject({ cosmos: 'visit-sloan-great-wall', ageGyr: null });
  outside('Back to timeline');
  expect(story.querySelector<HTMLInputElement>('.cosmic-slider')?.value).toBe('500');
  press('About A bridge between galaxies');
  press('Boötes Void');
  expect(store.get().cosmos).toBe('visit-bootes-void');
  expect(followsLight(store.get().cosmos)).toBe(false);
  expect(surveyVisit('visit-unknown')).toBeUndefined();
  clock.stop();
});

it('visits the deep field and nearby galaxy group from their own chapters', () => {
  const { outside, clock, store, card, press, see } = start();
  outside('Observations');
  expect(card.textContent).toContain('Stephan’s Quintet');
  press('Find in 3D');
  expect(store.get().cosmos).toBe('visit-stephans-quintet');
  outside('Back to timeline');
  see('Pull back');
  expect(card.textContent).toContain('Hubble Ultra Deep Field');
  press('Find in 3D');
  expect(store.get().cosmos).toBe('visit-hubble-ultra-deep-field');
  const shared = start();
  shared.store.set({ ...shared.store.get(), cosmos: store.get().cosmos });
  shared.outside('Back to timeline');
  expect(shared.story.open).toBe(true);
  shared.clock.stop();
  clock.stop();
});

it('compares both exposures for the same host and cycles all five pairs', () => {
  const { outside, clock, card, press, see } = start();
  outside('Big Bang');
  see('Acceleration');
  const img = card.querySelector('img');
  expect(img?.src).toContain('opo0652a.jpg');
  expect(card.textContent).toContain('NASA, ESA, and A. Riess');
  press('Host only');
  expect(img?.style.transform).toContain('-50%');
  press('Previous galaxy');
  expect(img?.style.transform).toContain('-80%');
  expect(card.textContent).toContain('Galaxy 5 of 5');
  press('With supernova');
  expect(img?.style.transform).toContain('-80%');
  expect(img?.style.transform).not.toContain('-50%');
  press('Next galaxy');
  expect(card.textContent).toContain('Galaxy 1 of 5');
  clock.stop();
});

it('keeps the exact official screen images and the Webb gallery available', () => {
  for (const file of ['webb/weic2505c', 'hubble/opo0652a', 'eso/potw2504a']) {
    const bytes = readFileSync('public/pictures/' + file + '.jpg');
    expect(bytes.readUInt16BE(0)).toBe(0xffd8);
    expect(bytes.byteLength).toBeLessThan(160000);
  }
  const visit = vi.fn();
  const el = observations('Early galaxies', {
    canLook: () => false,
    look: vi.fn(),
    survey: vi.fn(),
    visit,
  });
  expect(el.name).toBe('MoM-z14');
  const told = el.tell();
  expect(told.textContent).toContain('Naidu');
  button(told, 'JADES-GS-z13-1-LA').click();
  expect(visit).toHaveBeenCalledWith(expect.objectContaining({ id: 'jades-gs-z13-1-la' }), 'sky');
});

it('maps a selected Planck direction to the matching equatorial view with arrow keys or a tap', () => {
  expect(direction(-1, 0)?.yaw).toBeCloseTo(Math.PI);
  expect(direction(0, 0.5)?.pitch).toBeGreaterThan(0);
  expect(direction(1, 1)).toBeUndefined();
  expect(direction(1, 0.5)).toBeUndefined();
  const draw = vi.fn();
  const pixels = new Uint8ClampedArray(4 * 2048 * 1024).fill(128);
  const fake = {
    drawImage: vi.fn(),
    getImageData: () => ({ data: pixels }),
    createImageData: () => ({ data: pixels }),
    putImageData: draw,
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    fake as unknown as CanvasRenderingContext2D,
  );
  const look = vi.fn();
  for (const enabled of [false, true]) {
    const el = planckObservation(look, enabled);
    el.querySelector('img')?.dispatchEvent(new Event('load'));
    const sky = el.querySelector('canvas');
    if (!sky) throw Error('no map');
    if (!enabled) {
      expect(sky.hasAttribute('tabindex')).toBe(false);
      continue;
    }
    expect(el.textContent).toContain('RA 180.0°');
    sky.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    sky.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    expect(el.textContent).toContain('RA 189.0°');
    vi.spyOn(sky, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 400, 200));
    sky.click();
    expect(el.textContent).toContain('RA 189.0°');
    sky.dispatchEvent(new MouseEvent('click', { clientX: 300, clientY: 100 }));
    button(el, 'Explore this direction').click();
    expect(look).toHaveBeenCalledWith({ yaw: -Math.PI / 2, pitch: 0 });
  }
  expect(draw).toHaveBeenCalledTimes(2);
});
