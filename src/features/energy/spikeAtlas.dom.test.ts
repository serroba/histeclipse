// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import type { HistoryPainter, LayerHost } from '../../globe/layerHost';
import { atlasPaint, scale } from './spikeAtlas';

it('reuses the projection between years, repaints a new selection and clears the map', () => {
  const show = vi.fn<(paint: HistoryPainter | null) => void>();
  const paint = atlasPaint({ historyPaint: () => ({ show }) } as unknown as LayerHost);
  const rings = [
    [
      [1, 2],
      [3, 4],
      [1, 5],
    ],
  ] as const;
  const shapes = ['AAA', 'BBB', 'CCC'].map((code) => ({ code, rings }));
  paint({ shapes, selected: ['BBB', 'AAA'] });
  paint({ shapes, selected: ['BBB', 'AAA'] });
  expect(show).toHaveBeenCalledTimes(1);
  const draw = show.mock.calls[0]?.[0];
  if (!draw) throw new Error('No atlas painter');
  const stroke = vi.fn();
  const context = {
    canvas: { width: 360, height: 180 },
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    fillRect: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke,
  };
  draw({ getContext: () => null } as unknown as HTMLCanvasElement, false);
  draw({ ...context.canvas, getContext: () => context } as unknown as HTMLCanvasElement, false);
  expect(context.fillRect).toHaveBeenCalledWith(0, 0, 360, 180);
  expect(context.moveTo).toHaveBeenCalledWith(181, 88);
  expect(stroke).toHaveBeenCalledTimes(4);
  expect(context.restore).toHaveBeenCalledOnce();
  paint({ shapes, selected: [] });
  expect(show).toHaveBeenCalledTimes(2);
  paint();
  expect(show).toHaveBeenLastCalledWith(null);
});
it('labels the halfway height at one quarter of each reference value', () => {
  const person = scale('person', 1);
  expect(person.textContent).toContain('1 area mapped');
  expect(person.querySelector('span')?.textContent).toBe('2,500');
  const total = scale('power', 0);
  expect(total.textContent).toContain('0 areas mapped');
  expect(total.querySelector('span')?.textContent).toBe('750');
});
