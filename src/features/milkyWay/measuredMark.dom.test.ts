// @vitest-environment happy-dom
import { PerspectiveCamera } from 'three';
import { afterEach, expect, it, vi } from 'vitest';

import { measuredMark } from './measuredMark';
import { deepColour } from './starLight';

/** Earth radii in a light-year, the scene's scale. */
const RADII_PER_LY = 9_460_730_472_580.8 / 6378.137;
/** The stars' matrix with the Sun at `sun`, a light-year a light-year along each axis. */
const matrix = (sun: readonly [number, number, number]) => [
  ...[RADII_PER_LY, 0, 0, 0],
  ...[0, RADII_PER_LY, 0, 0],
  ...[0, 0, RADII_PER_LY, 0],
  ...sun,
  1,
];
const box = (left: number, top: number, width: number, height: number) =>
  ({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRect;

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

/** A globe 409 by 879 with a camera `lightYears` out along z, looking back at Earth. */
function setup(lightYears: number, wordsWidth = 120) {
  const container = document.createElement('div');
  container.style.setProperty('--free-top', '120px');
  container.style.setProperty('--free-bottom', '150px');
  document.body.append(container);
  vi.spyOn(container, 'getBoundingClientRect').mockReturnValue(box(0, 0, 409, 879));
  const camera = new PerspectiveCamera(35, 409 / 879, 1e-4, 2e15);
  const moveTo = (ly: number) => {
    camera.position.set(0, 0, ly * RADII_PER_LY);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
  };
  moveTo(lightYears);
  const hooks: (() => void)[] = [];
  const mark = measuredMark({ camera, container, afterRender: (hook) => hooks.push(hook) });
  const part = container.querySelector<HTMLElement>('[data-testid="measured-part"]');
  const ring = container.querySelector<HTMLElement>('.measured-ring');
  const words = container.querySelector<HTMLElement>('.measured-words');
  if (part === null || ring === null || words === null) throw new Error('no mark');
  vi.spyOn(words, 'offsetWidth', 'get').mockReturnValue(wordsWidth);
  vi.spyOn(words, 'offsetHeight', 'get').mockReturnValue(14);
  /** A frame, and the layout that follows every layer's names. */
  const frame = async () => {
    for (const hook of hooks) hook();
    await Promise.resolve();
  };
  const translated = (element: HTMLElement) =>
    (/translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(element.style.transform) ?? [])
      .slice(1)
      .map(Number);
  return { container, mark, part, ring, words, frame, moveTo, translated };
}

it('marks the Sun from the Milky Way stop: an outline at the stars’ reach, and the words', async () => {
  const { mark, part, ring, words, frame, translated } = setup(250_000);
  expect(part.hidden).toBe(true);
  mark.place(matrix([0, 0, 0]));
  await frame();
  expect(part.hidden).toBe(false);
  expect(part.style.opacity).toBe('1.000');
  expect(words.textContent).toBe('Measured star by star');
  // 1,623 light-years from 250,000: 9 px from the middle on a view 879 px tall.
  const radius = Number.parseFloat(ring.style.width) / 2;
  expect(radius).toBeCloseTo(9.05, 1);
  const [x = 0, y = 0] = translated(ring);
  expect(x + radius).toBeCloseTo(204.5, 0);
  expect(y + radius).toBeCloseTo(439.5, 0);
  // The words under it, centred.
  const [wordsX = 0, wordsY = 0] = translated(words);
  expect(wordsX).toBeCloseTo(204.5 - 60, 0);
  expect(wordsY).toBeCloseTo(439.5 + radius + 4, 0);
});

it('is drawn before the stars arrive, and takes their colour when they do', async () => {
  const { mark, part, frame } = setup(250_000);
  mark.place(matrix([0, 0, 0]));
  await frame();
  expect(part.hidden).toBe(false);
  expect(part.style.getPropertyValue('--measured-colour')).toBe('');
  mark.stars({ positions: [0, 0, 800], deep: [...deepColour(1.5), ...deepColour(1.5)] });
  const [red = 0, green = 0, blue = 0] = part.style
    .getPropertyValue('--measured-colour')
    .split(' ')
    .map(Number);
  expect(red).toBe(255);
  expect(green).toBeLessThan(160);
  expect(blue).toBeLessThan(green);
  // And the outline at their own reach: 800 light-years, not the catalogue's 1,623.
  await frame();
  expect(
    Number.parseFloat(part.querySelector<HTMLElement>('.measured-ring')?.style.width ?? ''),
  ).toBeCloseTo(8.9, 1);
});

it('keeps its words clear of the names shown, wherever they are', async () => {
  const { container, mark, words, frame, translated } = setup(250_000, 180);
  const name = document.createElement('button');
  name.className = 'space-name';
  // A name under the Sun, as wide as a phone's font may draw it.
  vi.spyOn(name, 'getBoundingClientRect').mockReturnValue(box(150, 445, 220, 30));
  const gone = document.createElement('button');
  gone.className = 'space-name';
  gone.hidden = true;
  vi.spyOn(gone, 'getBoundingClientRect').mockReturnValue(box(0, 0, 409, 879));
  container.append(name, gone);
  mark.place(matrix([0, 0, 0]));
  await frame();
  const [x = 0, y = 0] = translated(words);
  expect(words.style.visibility).toBe('');
  expect(y + 14 <= 445 || y >= 475 || x + 180 <= 150 || x >= 370).toBe(true);
});

it('leaves its words out where no place is clear, and keeps the outline', async () => {
  const { container, mark, part, words, frame } = setup(250_000);
  const name = document.createElement('button');
  name.className = 'space-name';
  vi.spyOn(name, 'getBoundingClientRect').mockReturnValue(box(0, 0, 409, 879));
  container.append(name);
  mark.place(matrix([0, 0, 0]));
  await frame();
  expect(part.hidden).toBe(false);
  expect(words.style.visibility).toBe('hidden');
  name.remove();
  await frame();
  expect(words.style.visibility).toBe('');
  // Not yet drawn by the page: no width to place.
  vi.spyOn(words, 'offsetWidth', 'get').mockReturnValue(0);
  await frame();
  expect(words.style.visibility).toBe('hidden');
});

it('gives way to the stars coming in, and comes back going out', async () => {
  const { mark, part, frame, moveTo } = setup(10_000);
  mark.place(matrix([0, 0, 0]));
  await frame();
  const between = Number(part.style.opacity);
  expect(between).toBeGreaterThan(0);
  expect(between).toBeLessThan(1);
  for (const ly of [4600, 1000, 100, 20]) {
    moveTo(ly);
    await frame();
    expect(part.hidden).toBe(true);
  }
  moveTo(30_000);
  await frame();
  expect(part.hidden).toBe(false);
  expect(part.style.opacity).toBe('1.000');
});

it('is not drawn where the stars are not, nor behind the camera, nor past the Galaxy', async () => {
  const { mark, part, frame, moveTo } = setup(250_000);
  await frame();
  expect(part.hidden).toBe(true);
  mark.place(matrix([0, 0, 0]));
  await frame();
  expect(part.hidden).toBe(false);
  mark.place(null);
  expect(part.hidden).toBe(true);
  // The Sun behind the camera: twice as far along z as the camera, which looks back at Earth.
  mark.place(matrix([0, 0, 500_000 * RADII_PER_LY]));
  await frame();
  expect(part.hidden).toBe(true);
  mark.place(matrix([0, 0, 0]));
  moveTo(500_000);
  await frame();
  expect(part.hidden).toBe(true);
});

it('widens to stars drawn one by one, keeps that when the others arrive, and clears the zoom’s words', async () => {
  const { mark, part, ring, words, frame, translated } = setup(250_000);
  mark.place(matrix([0, 0, 0]));
  mark.drawn(10_000);
  mark.stars({ positions: [3, 4, 0], deep: deepColour(1) });
  await frame();
  expect(part.dataset['drawn']).toBe('');
  expect(Number.parseFloat(ring.style.width) / 2).toBeCloseTo(55.8, 0);
  const [, under = 0] = translated(words);
  // The zoom's distance, outside the globe's element, lies where the words were.
  const rail = document.createElement('div');
  rail.className = 'zoom-rail';
  const reading = document.createElement('span');
  reading.className = 'zoom-reading';
  rail.append(reading);
  document.body.append(rail);
  vi.spyOn(reading, 'getBoundingClientRect').mockReturnValue(box(140, under, 120, 16));
  await frame();
  expect(translated(words)[1]).toBeLessThan(under);
});
