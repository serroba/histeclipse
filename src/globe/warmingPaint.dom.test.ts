// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';

import type { ChangeGrid } from '../data/warmingLevels';
import { measuredPainter, UNMEASURED } from './warmingPaint';

afterEach(() => {
  vi.restoreAllMocks();
});

/** −2, 0 and +2 °C, a node never measured, one with no baseline, and +4, on a −3 to 7 scale. */
const map: ChangeGrid = {
  columns: 3,
  rows: 2,
  low: 0,
  high: 255,
  pixels: new Uint8ClampedArray(
    [
      [8, 10, 255, 255],
      [10, 10, 255, 255],
      [12, 10, 255, 255],
      [0, 10, 255, 0],
      [12, 0, 0, 255],
      [14, 10, 255, 255],
    ].flat(),
  ),
};

function setUp() {
  const data = new Uint8ClampedArray(map.pixels.length);
  const canvas = Object.assign(document.createElement('canvas'), { width: 3600, height: 1800 });
  const strokes: unknown[] = [];
  const context = {
    canvas,
    strokeStyle: '',
    createImageData: () => ({ data }),
    putImageData: vi.fn(),
    drawImage: vi.fn(),
    scale: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke() {
      strokes.push(this.strokeStyle);
    },
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  );
  return { canvas, data, strokes, context };
}

it('paints a measured change colder and warmer on one scale, and grey where there is none', () => {
  const { canvas, data, context } = setUp();
  measuredPainter({ map, countries: null })?.(canvas, false);
  const node = (at: number) => [...data.slice(at * 4, at * 4 + 4)];
  expect(node(0)).toEqual([116, 173, 209, 255]);
  expect(node(1)).toEqual([255, 247, 222, 255]);
  expect(node(2)).toEqual([253, 174, 97, 255]);
  expect(node(3)).toEqual([...UNMEASURED, 255]);
  expect(node(4)).toEqual([...UNMEASURED, 255]);
  expect(node(5)).toEqual([215, 48, 39, 255]);
  expect(context.drawImage).toHaveBeenCalledOnce();
});

it('draws today’s outlines fainter where a year’s own states are drawn over them', () => {
  const { canvas, strokes } = setUp();
  const countries = [
    [
      [
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 0],
      ],
    ],
  ] as const;
  const paint = measuredPainter({ map, countries });
  paint?.(canvas, false);
  paint?.(canvas, true);
  expect(strokes).toEqual(['rgba(24, 27, 47, 0.72)', 'rgba(24, 27, 47, 0.3)']);
});
