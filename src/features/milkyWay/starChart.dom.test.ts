// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { boxOf, chartSaid, LIT_PICK, litBy, plot, starChart, type Pen } from './starChart';
import type { ChartedStars } from './starFile';
import { STAR_GROUPS } from './starGroups';

/** Three stars: one like the Sun, an orange giant, and one whose colour was not measured. */
const STARS: ChartedStars = {
  count: 3,
  positions: new Float32Array([4.3, 0, 0, 0, 37, 0, 0, 0, 9]),
  absolute: new Float32Array([4.34, -0.31, 1]),
  colours: new Float32Array(9).fill(1),
  deep: new Float32Array([1, 0.9, 0.7, 1, 0.5, 0.2, 1, 1, 1]),
  light: new Float32Array([3.2, 5.6, 4.9]),
  groups: new Float32Array([1, 2, 0]),
  bv: new Float32Array([0.71, 1.24, Number.NaN]),
  found: [
    { count: 1, farthest: 4.3, names: ['Alpha Centauri'] },
    { count: 1, farthest: 37, names: ['Arcturus'] },
    { count: 0, farthest: 0, names: [] },
    { count: 0, farthest: 0, names: [] },
  ],
};

const group = (id: string) => {
  const found = STAR_GROUPS.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no group ${id}`);
  return found;
};

describe('a kind’s box on the chart', () => {
  it('is where its colours and its light are, hot on the left and more light up', () => {
    const sun = boxOf(group('sun-like'));
    // B−V 0.6 to 0.8 of −0.4 to 2; magnitudes 3.84 to 5.82 of −7.5 to 16.5.
    expect(sun.left).toBeCloseTo(41.67, 1);
    expect(sun.width).toBeCloseTo(8.33, 1);
    expect(sun.top).toBeCloseTo(47.2, 1);
    expect(sun.height).toBeCloseTo(8.3, 1);
  });

  it('is held to the chart where the kind has no end', () => {
    const blue = boxOf(group('hot-blue'));
    expect(blue.left).toBe(0);
    expect(blue.top).toBe(0);
    expect(blue.left + blue.width).toBeCloseTo(16.67, 1);
    const dwarfs = boxOf(group('red-dwarfs'));
    expect(dwarfs.left + dwarfs.width).toBe(100);
    expect(dwarfs.top + dwarfs.height).toBe(100);
  });

  it('keeps the four apart', () => {
    const boxes = STAR_GROUPS.map(boxOf);
    for (const [index, a] of boxes.entries())
      for (const b of boxes.slice(index + 1)) {
        const apart =
          a.left + a.width <= b.left + 1e-9 ||
          b.left + b.width <= a.left + 1e-9 ||
          a.top + a.height <= b.top + 1e-9 ||
          b.top + b.height <= a.top + 1e-9;
        expect(apart).toBe(true);
      }
  });
});

describe('the points of the chart', () => {
  it('draws each star whose colour was measured once, in its own colour, over those before it', () => {
    const drawn: { style: string; at: number[] }[] = [];
    const pen: Pen = {
      fillStyle: '',
      globalCompositeOperation: 'source-over',
      fillRect(...at: number[]) {
        drawn.push({ style: pen.fillStyle as string, at });
      },
    };
    plot(pen, STARS);
    expect(pen.globalCompositeOperation).toBe('source-over');
    expect(drawn.map(({ style }) => style)).toEqual([
      'rgb(255 229 178 / 0.6)',
      'rgb(255 128 51 / 0.6)',
    ]);
    const [sun, giant] = drawn.map(({ at }) => at);
    // The giant is redder, so to the right, and gives off more light, so higher.
    expect(giant?.[0]).toBeGreaterThan(sun?.[0] ?? Infinity);
    expect(giant?.[1]).toBeLessThan(sun?.[1] ?? 0);
    expect(sun?.slice(2)).toEqual([3, 2]);
  });

  it('draws white a star with no colour worked out, at the top a star with no light', () => {
    const drawn: string[] = [];
    const at: number[][] = [];
    const pen: Pen = {
      fillStyle: '',
      globalCompositeOperation: 'source-over',
      fillRect(...where: number[]) {
        drawn.push(pen.fillStyle as string);
        at.push(where);
      },
    };
    plot(pen, { ...STARS, count: 1, deep: new Float32Array(0), absolute: new Float32Array(0) });
    expect(drawn).toEqual(['rgb(255 255 255 / 0.6)']);
    expect(at[0]?.[1]).toBe(Math.round((7.5 / 24) * 438));
  });
});

describe('a pick of a kind', () => {
  it('lights it, puts it out when it is the one lit, and names none otherwise', () => {
    const state = { lit: null, topic: 'stars' } as const;
    const lit = litBy(`${LIT_PICK}orange-giants`)(state);
    expect(lit).toEqual({ lit: 'orange-giants', topic: 'stars' });
    expect(litBy(`${LIT_PICK}orange-giants`)(lit)).toEqual(state);
    expect(litBy(`${LIT_PICK}red-dwarfs`)(lit).lit).toBe('red-dwarfs');
    expect(litBy(`${LIT_PICK}green`)(state)).toBe(state);
  });
});

describe('the words under the chart', () => {
  it('say the file is on its way, or did not load', () => {
    expect(chartSaid({ stars: null, lit: null })).toBe('The measured stars are on their way.');
    expect(chartSaid({ stars: 'failed', lit: 'hot-blue' })).toContain('did not load');
  });

  it('say how many stars there are to pick from, then the kind lit', () => {
    expect(chartSaid({ stars: STARS, lit: null })).toBe(
      '3 stars measured one by one. Pick a kind to light it among them.',
    );
    expect(chartSaid({ stars: STARS, lit: 'orange-giants' })).toMatch(
      /^1 orange giants: .* Arcturus is among them\. The farthest is 40 light-years away\.$/,
    );
    // A file that came without a kind's count says of it what it says of none.
    expect(chartSaid({ stars: { ...STARS, found: [] }, lit: 'orange-giants' })).toContain(
      'Pick a kind',
    );
  });
});

describe('the chart', () => {
  const parts = (root: HTMLElement) => ({
    buttons: [...root.querySelectorAll('button')],
    frame: root.querySelector<HTMLElement>('.star-chart-frame'),
    said: root.querySelector('.star-chart-said'),
  });

  it('is four buttons in a named group, each a pick, none pressed', () => {
    const { root, show } = starChart();
    expect(root.hidden).toBe(true);
    show({ stars: STARS, lit: null });
    expect(root.hidden).toBe(false);
    const { buttons, frame, said } = parts(root);
    expect(buttons.map((button) => button.textContent)).toEqual([
      'Stars like the Sun',
      'Orange giants',
      'Hot blue stars',
      'Red dwarfs',
    ]);
    expect(buttons.map((button) => button.dataset['pick'])).toEqual([
      'galaxy:lit-sun-like',
      'galaxy:lit-orange-giants',
      'galaxy:lit-hot-blue',
      'galaxy:lit-red-dwarfs',
    ]);
    expect(buttons.every((button) => button.getAttribute('aria-pressed') === 'false')).toBe(true);
    expect(buttons[0]?.closest('[role="group"]')?.getAttribute('aria-label')).toBe(
      'Kinds of star to light',
    );
    expect(frame?.hidden).toBe(true);
    expect(said?.getAttribute('aria-live')).toBe('polite');
    expect(said?.textContent).toContain('3 stars measured one by one');
    expect(root.querySelector('canvas')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('frames the kind lit, presses its button and says its count in words', () => {
    const { root, show } = starChart();
    show({ stars: STARS, lit: 'sun-like' });
    const { buttons, frame, said } = parts(root);
    expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'true',
      'false',
      'false',
      'false',
    ]);
    expect(frame?.hidden).toBe(false);
    expect(frame?.style.left).toBe('41.67%');
    expect(frame?.style.width).toBe('8.33%');
    expect(said?.textContent).toMatch(/^1 stars like the Sun: yellow as the Sun is/);
    show({ stars: STARS, lit: null });
    expect(frame?.hidden).toBe(true);
    show(null);
    expect(root.hidden).toBe(true);
  });

  it('asks for the file while it has none, and draws the stars once when they come', () => {
    const { root, show } = starChart();
    const want = vi.fn();
    const pen: Pen = { fillStyle: '', globalCompositeOperation: 'source-over', fillRect: vi.fn() };
    const canvas = root.querySelector('canvas');
    if (canvas === null) throw new Error('no canvas');
    const context = vi.spyOn(canvas, 'getContext').mockReturnValue(pen as CanvasRenderingContext2D);
    show({ stars: null, lit: null, want });
    show({ stars: null, lit: null });
    expect(want).toHaveBeenCalledTimes(1);
    expect(context).not.toHaveBeenCalled();
    show({ stars: STARS, lit: null, want });
    show({ stars: STARS, lit: 'orange-giants', want });
    expect(want).toHaveBeenCalledTimes(1);
    expect(context).toHaveBeenCalledTimes(1);
    expect(pen.fillRect).toHaveBeenCalledTimes(2);
  });

  it('says so, and draws nothing, where the file failed or the canvas cannot be drawn on', () => {
    const { root, show } = starChart();
    show({ stars: 'failed', lit: null });
    expect(parts(root).said?.textContent).toContain('did not load');
    const canvas = root.querySelector('canvas');
    if (canvas === null) throw new Error('no canvas');
    vi.spyOn(canvas, 'getContext').mockReturnValue(null);
    show({ stars: STARS, lit: null });
    expect(parts(root).said?.textContent).toContain('3 stars');
  });

  it('brings a pick’s count into view, and not the words it opens with or the file’s arrival', () => {
    const { root, show } = starChart();
    const said = root.querySelector<HTMLElement>('.star-chart-said');
    if (said === null) throw new Error('no words');
    const scrolled = vi.spyOn(said, 'scrollIntoView').mockImplementation(() => undefined);
    show({ stars: null, lit: 'sun-like' });
    show({ stars: STARS, lit: 'sun-like' });
    expect(scrolled).not.toHaveBeenCalled();
    show({ stars: STARS, lit: 'orange-giants' });
    expect(scrolled).toHaveBeenCalledWith({ block: 'nearest' });
    // The same again says nothing new.
    show({ stars: STARS, lit: 'orange-giants' });
    expect(scrolled).toHaveBeenCalledTimes(1);
  });

  it('links the paper a kind’s sentence cites', () => {
    const { root, show } = starChart();
    const found = [...STARS.found.slice(0, 3), { count: 2, farthest: 6, names: [] }];
    show({ stars: { ...STARS, found }, lit: 'red-dwarfs' });
    const link = root.querySelector('.star-chart-said a');
    expect(link?.textContent).toMatch(/^Henry .* 2006$/);
    expect(link?.getAttribute('href')).toBe('https://doi.org/10.1086/508233');
  });
});
