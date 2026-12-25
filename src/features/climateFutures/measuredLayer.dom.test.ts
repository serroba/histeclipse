// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import index from '../../../public/data/warming/index.json';
import type { HistoryPainter, LayerHost } from '../../globe/layerHost';
import type { Ring } from '../../util/polygons';
import { coastsOf, measuredLayer } from './measuredLayer';
import { frameOf, type MeasuredMap } from './record';

afterEach(() => {
  vi.restoreAllMocks();
});

const box = (west: number, east: number): Ring => [
  [west, 0],
  [east, 0],
  [east, 10],
  [west, 10],
  [west, 0],
];

describe('the measured map on the globe over the years (#2181)', () => {
  it('keeps the coasts and leaves out a border, though its two sides do not quite meet', () => {
    const coasts = coastsOf([[box(0, 10)], [box(10.1, 20)]]);
    const drawn = coasts.flatMap((run) => run.slice(1).map((to, i) => [run[i], to]));
    expect(drawn).toHaveLength(6);
    expect(drawn).not.toContainEqual([
      [10, 0],
      [10, 10],
    ]);
    expect(drawn).toContainEqual([
      [0, 10],
      [0, 0],
    ]);
  });

  it('takes no coast from an outline cut at the date line', () => {
    const drawn = coastsOf([[box(170, 180), box(-180, -170)]]).flatMap((run) =>
      run.slice(1).map((to, i) => [run[i], to]),
    );
    expect(drawn).toHaveLength(6);
  });

  it('shows the map whose five years hold the year, from the first to the last', () => {
    const file = (year: number) => frameOf(index, year)?.file ?? null;
    expect([1850, 1851, 1855, 1856, 2000, 2001, 2024, 2090].map(file)).toEqual([
      null,
      '1855.png',
      '1855.png',
      '1860.png',
      '2000.png',
      '2005.png',
      '2024.png',
      '2024.png',
    ]);
    expect(frameOf({ frames: [], years: 5 }, 2000)).toBeNull();
  });

  it('colours warmer and colder apart, and leaves clear what has too few records', () => {
    const data = new Uint8ClampedArray(16);
    const canvas = Object.assign(document.createElement('canvas'), { width: 360, height: 180 });
    const context = {
      canvas,
      createImageData: () => ({ data }),
      putImageData: vi.fn(),
      drawImage: vi.fn(),
      scale: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      context as unknown as CanvasRenderingContext2D,
    );
    const container = document.createElement('div');
    const show = vi.fn((painter: HistoryPainter | null) => painter?.(canvas, false));
    const layer = measuredLayer({
      container,
      historyPaint: () => ({ show }),
    } as unknown as LayerHost);
    const map: MeasuredMap = {
      from: 1996,
      to: 2000,
      columns: 2,
      rows: 2,
      low: 0,
      high: 255,
      pixels: new Uint8ClampedArray([12, 10, 0, 255, 6, 10, 0, 255, 10, 10, 0, 255, 90, 10, 0, 0]),
    };
    const coasts = [box(0, 10)];
    layer.update({ map, coasts });
    layer.update({ map, coasts });
    expect(show).toHaveBeenCalledOnce();
    expect([...data]).toEqual([
      253, 174, 97, 255, 116, 173, 209, 255, 255, 247, 222, 255, 0, 0, 0, 0,
    ]);
    expect(context.stroke).toHaveBeenCalled();
    expect(container.dataset['measuredWarming']).toBe('1996-2000');
    layer.update(null);
    expect(container.dataset['measuredWarming']).toBe('off');
  });
});
