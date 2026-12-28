// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { momentTerrain } from './momentTerrain';
import { offScreen } from './fanVisibility';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function setup() {
  vi.useFakeTimers();
  const canvas = document.createElement('canvas');
  const pen = {
    canvas,
    globalAlpha: 1,
    fillRect: vi.fn(),
    drawImage: vi.fn(),
    setTransform: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    getImageData: () => ({ data: new Uint8ClampedArray(60) }),
    putImageData: vi.fn(),
  };
  const context = pen as unknown as CanvasRenderingContext2D;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);
  const requests: string[] = [];
  vi.stubGlobal(
    'Image',
    class {
      src = '';
      naturalWidth = 5;
      naturalHeight = 3;
      decode() {
        requests.push(this.src);
        if (this.src.endsWith('scrub.webp')) {
          this.naturalWidth = 4048;
          this.naturalHeight = 1840;
        }
        return Promise.resolve();
      }
    },
  );
  const surface = momentTerrain(
    canvas,
    (ma) => '/maps/' + String(ma) + '.webp',
    { flat: 1, longitude: 0 },
    vi.fn(),
  );
  function frame(at: number, key = 'still') {
    surface.load(at, true);
    surface.draw(context, at, key, 320, 160);
  }
  return { frame, canvas, surface, requests, pen };
}

it('reuses neighbouring views until the camera or interval changes and restores detail on pause', async () => {
  const { frame, canvas, surface, requests, pen } = setup();
  frame(220);
  await vi.advanceTimersByTimeAsync(20);
  pen.fillRect.mockClear();
  frame(219);
  expect(surface.active()).toBe(true);
  expect(pen.fillRect).toHaveBeenCalledTimes(2);
  frame(216);
  expect(canvas.dataset['terrainMa']).toBe('215');
  expect(pen.fillRect).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(5);
  frame(214);
  expect(pen.fillRect).toHaveBeenCalledTimes(3);
  frame(213, 'turn');
  expect(pen.fillRect).toHaveBeenCalledTimes(5);
  expect(pen.globalAlpha).toBe(1);
  expect(requests).toEqual([
    '/maps/scrub.webp',
    '/maps/220.webp',
    '/maps/210.webp',
    '/maps/205.webp',
  ]);
  surface.load(210);
  frame(209);
  await vi.advanceTimersByTimeAsync(10);
  expect(surface.active()).toBe(true);
  surface.load(205);
  await vi.advanceTimersByTimeAsync(10);
  expect(surface.active()).toBe(false);
  expect(canvas.dataset['terrainMa']).toBe('205');
  surface.reset();
  expect(canvas.dataset['terrainMa']).toBeUndefined();
});

it('skips only a fan reported offscreen and resumes when it comes into view', () => {
  const canvas = document.createElement('canvas');
  let report: (visible: boolean) => void = vi.fn();
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        report = (visible) => {
          callback([{ isIntersecting: visible }]);
        };
      }
      observe = vi.fn();
    },
  );
  expect(offScreen(canvas)).toBe(false);
  report(false);
  expect(offScreen(canvas)).toBe(true);
  report(true);
  expect(offScreen(canvas)).toBe(false);
});
