// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import catalogue from '../../../e2e/fixtures/universe/landmarks.json' with { type: 'json' };
import { WEBB_GALAXIES, webbTarget } from '../../data/webbGalaxies';
import { COSMIC_END } from '../../deepTime/cosmicTime';
import { densityAt, scene } from './cosmicScene';
import { END, LIGHT, REVEAL, momentAt, secondsAt } from './journeyTime';

const source = readFileSync('public/textures/web-density-v1.bin');
const bytes = source.subarray(64);
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('pairs each Webb image with the same spectrum and age as its catalogue landmark', () => {
  for (const { id, image, redshift, ageGyr } of WEBB_GALAXIES) {
    expect(catalogue.records.find((r) => r.id === id)).toMatchObject({ ageGyr, redshift });
    expect(webbTarget('webb-' + id)?.id).toBe(id);
    expect(readFileSync('public/pictures/webb/' + image + '.jpg').readUInt16BE(0)).toBe(0xffd8);
  }
  expect(webbTarget('webb-unknown')).toBeUndefined();
});

it('keeps the model clock monotone between chapter stops and restores ages to the same frame', () => {
  expect(secondsAt(0, 'nuclei')).toBe(2.5);
  expect(secondsAt(0, 'inflation')).toBe(0);
  expect(secondsAt(100, null)).toBe(END);
  expect(momentAt(LIGHT).stretch).toBeCloseTo(1, 2);
  expect(momentAt(END).age).toBeCloseTo(COSMIC_END);
  expect(momentAt(2.6).when).toContain('3 minutes');
  expect(momentAt(3.4).epoch).toBe('equality');
  for (let i = 41; i <= 299; i++) {
    const m = momentAt(i / 10);
    expect(secondsAt(m.age, null)).toBeCloseTo(i / 10);
    expect(m.stretch).toBeGreaterThan(momentAt((i - 1) / 10).stretch);
  }
});

it('pins the generated data and blends the same cells at equal log-scale intervals', () => {
  expect(createHash('sha256').update(source).digest('hex')).toBe(
    '0996a311ccd61158bdd213402915821547d0d782fe84ba9bdc0755aab07da781',
  );
  const cells = 192 ** 2;
  expect(source.subarray(0, 64).toString()).toContain('HISTWEB1\0planck2018Cosmology\0camb2000');
  expect(bytes.length).toBe(17 * (cells + 49152 * 4));
  const first = densityAt(bytes, 0.0001);
  const final = densityAt(bytes, 1);
  const middle = densityAt(bytes, 0.01 * 100 ** (8.5 / 16));
  for (let i = 0; i < cells; i += 317) {
    expect(first[i]).toBe(bytes[i]);
    expect(final[i]).toBe(bytes[16 * cells + i]);
    expect(middle[i]).toBe((bytes.readUInt8(8 * cells + i) + bytes.readUInt8(9 * cells + i)) / 2);
  }
  expect(Math.max(...final)).toBeGreaterThan(Math.max(...first));
});

function renderer(response: Response) {
  const canvas = document.createElement('canvas');
  const image = (width: number, height: number) => ({
    width,
    height,
    data: new Uint8ClampedArray(width * height * 4),
  });
  const ctx = {
    canvas,
    createImageData: image,
    putImageData: vi.fn(),
    drawImage: vi.fn(),
    getImageData: () => image(1024, 512),
    translate: vi.fn(),
    scale: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    fillRect: vi.fn(),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
  };
  const context = vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  vi.stubGlobal(
    'Image',
    class {
      decode() {
        return Promise.resolve();
      }
    },
  );
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
  const refresh = vi.fn();
  const paint = scene(canvas, refresh);
  return { ctx, refresh, paint, context };
}

it('renders the plasma, Planck texture, moving matter and density peaks from local assets', async () => {
  const { ctx, paint, refresh } = renderer(new Response(new Uint8Array(source)));
  expect(paint(momentAt(0))).toBe('plasma');
  expect(paint(momentAt(10))).toBe('loading');
  await vi.waitFor(() => {
    expect(refresh).toHaveBeenCalledTimes(2);
  });
  expect(paint(momentAt(4.4))).toBe('planck');
  expect(paint(momentAt(6))).toBe('web');
  expect(paint(momentAt(9))).toBe('web');
  expect(ctx.createRadialGradient).not.toHaveBeenCalled();
  expect(paint(momentAt(17))).toBe('web');
  expect(ctx.createRadialGradient).toHaveBeenCalled();
  expect(ctx.fillRect.mock.calls.length).toBeGreaterThan(10000);
});

it('draws the full present slice once and only changes its magnification during the pullback', async () => {
  const { ctx, paint, refresh } = renderer(new Response(new Uint8Array(source)));
  await vi.waitFor(() => {
    expect(refresh).toHaveBeenCalledTimes(2);
  });
  expect(paint(momentAt(REVEAL))).toBe('web');
  const draws = ctx.fillRect.mock.calls.length;
  expect(draws).toBeGreaterThan(1000);
  expect(paint(momentAt(REVEAL + 2))).toBe('web');
  expect(ctx.fillRect.mock.calls.length).toBe(draws + 1);
  expect(ctx.drawImage.mock.calls.at(-1)?.[0]).toBe(ctx.drawImage.mock.calls.at(-2)?.[0]);
});

it.each([404, 200])('labels missing or truncated data unavailable, HTTP %i', async (status) => {
  const { paint, refresh } = renderer(new Response('short', { status }));
  await vi.waitFor(() => {
    expect(refresh).toHaveBeenCalledTimes(2);
  });
  expect(paint(momentAt(12))).toBe('unavailable');
});

it('carries the web and ruler together and exposes the late acceleration at constant clock speed', () => {
  const initial = momentAt(13);
  const now = momentAt(REVEAL);
  expect(initial.sinceGalaxies).toBeCloseTo(1);
  expect(now.sinceGalaxies).toBeCloseTo(15.44, 1);
  expect(now.boxWidth / initial.boxWidth).toBeGreaterThan(3);
  const left = momentAt(20);
  const middle = momentAt(25);
  expect(now.age - middle.age).toBeCloseTo(middle.age - left.age);
  const change = (t: number) => momentAt(t + 1).boxWidth - momentAt(t).boxWidth;
  expect(change(20)).toBeGreaterThan(change(24));
  expect(change(29)).toBeGreaterThan(change(25));
  expect(momentAt(END).scale).toBeCloseTo(1);
});

it('keeps the illustrated glow if the Planck texture cannot be read', async () => {
  const { paint, refresh, context } = renderer(new Response(new Uint8Array(source)));
  context.mockReturnValue(null);
  await vi.waitFor(() => {
    expect(refresh).toHaveBeenCalledOnce();
  });
  expect(paint(momentAt(4.5))).toBe('plasma');
  expect(paint(momentAt(8))).toBe('web');
});

it('does not claim to draw data without a usable rendering context', async () => {
  vi.stubGlobal(
    'Image',
    class {
      decode() {
        return Promise.reject(new Error('missing texture'));
      }
    },
  );
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 404 })));
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const refresh = vi.fn();
  const paint = scene(document.createElement('canvas'), refresh);
  expect(paint(momentAt(15))).toBe('unavailable');
  await vi.waitFor(() => {
    expect(refresh).toHaveBeenCalledOnce();
  });
  expect(secondsAt(momentAt(LIGHT).age, null)).toBeCloseTo(LIGHT);
});
