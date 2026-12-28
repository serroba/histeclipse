// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { WarmingMap } from '../../data/warmingLevels';
import type { HistoryPainter, LayerHost } from '../../globe/layerHost';
import { climateLayer, projected } from './climateLayer';

afterEach(() => {
  vi.restoreAllMocks();
});

const map: WarmingMap = {
  level: 2,
  variable: 'temperature',
  columns: 3,
  rows: 2,
  low: 0,
  high: 255,
  models: 4,
  pixels: new Uint8ClampedArray([2, 3, 2, 12, 0, 12].flatMap((v) => [v, 0, 255, 255])),
  mask: new Uint8ClampedArray([0, 128, 0, 255, 128, 255].flatMap((v) => [v, v, v, 255])),
};

function setup() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 3600, height: 1800 });
  const data = new Uint8ClampedArray(map.pixels.length);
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
    rect: vi.fn(),
    clip: vi.fn(),
    stroke: vi.fn(),
  };
  const getContext = vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(context as unknown as CanvasRenderingContext2D);
  const container = document.createElement('div');
  const show = vi.fn((painter: HistoryPainter | null) => painter?.(canvas, false));
  const layer = climateLayer({ container, historyPaint: () => ({ show }) } as unknown as LayerHost);
  return { context, getContext, data, show, layer, dataset: container.dataset };
}

describe('Climate futures on the globe', () => {
  it('centres extreme nodes on the edges and keeps the same warming scale at every level', () => {
    const { context, data, layer, dataset, show } = setup();
    const input = { map, agreement: false, countries: null };
    layer.update(input);
    layer.update({ ...input });
    expect(show).toHaveBeenCalledOnce();
    expect(dataset['climateProjection']).toBe('temperature:2:plain');
    expect(context.drawImage).toHaveBeenCalledWith(expect.any(HTMLCanvasElement), -0.5, -0.5);
    expect(context.scale).toHaveBeenCalledWith(1800, 1800);
    expect(context.stroke).not.toHaveBeenCalled();
    expect([...data.slice(0, 8)]).toEqual([253, 174, 97, 255, 234, 111, 68, 255]);
    expect([...data.slice(-4)]).toEqual([165, 0, 38, 255]);
    const before = data.slice();
    layer.update({ ...input, map: { ...map, level: 4 } });
    expect(data).toEqual(before);
    expect(dataset['climateProjection']).toBe('temperature:4:plain');
    layer.update(null);
    expect(show).toHaveBeenLastCalledWith(null);
    expect(dataset['climateProjection']).toBe('off');
  });

  it('centres rainfall on the packed zero and hatches weak and conflicting nodes separately', () => {
    const { context, data, layer, dataset } = setup();
    const pixels = new Uint8ClampedArray([5, 55, 5, 75, 120, 75].flatMap((v) => [v, 55, 255, 255]));
    const rain: WarmingMap = { ...map, pixels, variable: 'precipitation' };
    layer.update({ map: rain, agreement: true, countries: null });
    expect(dataset['climateProjection']).toBe('precipitation:2:agreement');
    expect([...data.slice(0, 8)]).toEqual([140, 81, 10, 255, 245, 244, 233, 255]);
    expect([...data.slice(12, 20)]).toEqual([85, 187, 181, 255, 1, 102, 94, 255]);
    expect(context.clip).toHaveBeenCalledTimes(2);
    expect(context.rect.mock.calls).toEqual([
      [0.5, -0.5, 1, 1],
      [-0.5, 0.5, 3, 1],
      [-0.5, 0.5, 1, 1],
      [1.5, 0.5, 1, 1],
    ]);
    layer.update({ map: rain, agreement: false, countries: null });
    expect(context.drawImage).toHaveBeenCalledTimes(2);
    expect(context.clip).toHaveBeenCalledTimes(2);
    expect(context.save.mock.calls.length).toBe(context.restore.mock.calls.length);
  });

  it('draws outlines as they arrive, splitting at the date line', () => {
    const { context, layer } = setup();
    layer.update({ map, agreement: false, countries: null });
    layer.update({
      map,
      agreement: false,
      countries: [
        [
          [
            [179, 0],
            [-179, 0],
          ],
        ],
      ],
    });
    expect(context.stroke).toHaveBeenCalledTimes(2);
    expect(context.lineTo).toHaveBeenCalledWith(10, 900);
    expect(context.lineTo).toHaveBeenCalledWith(3610, 900);
  });

  it('skips a canvas that cannot be painted', () => {
    const { getContext, layer, context, show } = setup();
    getContext
      .mockReturnValueOnce(context as unknown as CanvasRenderingContext2D)
      .mockReturnValue(null);
    layer.update({ map, agreement: false, countries: null });
    expect(context.drawImage).not.toHaveBeenCalled();
    layer.update({ map, agreement: true, countries: null });
    expect(show).toHaveBeenLastCalledWith(null);
  });
  it('paints the other path’s map for beyond the curtain, and one map once when both show it (#2405)', () => {
    const { layer, show, dataset } = setup();
    const other: WarmingMap = { ...map, level: 4 };
    layer.update({ map, agreement: true, countries: null, other });
    expect(show).toHaveBeenLastCalledWith(expect.any(Function), expect.any(Function));
    expect(dataset['climateProjection']).toBe('temperature:2:agreement');
    expect(dataset['climateBeyond']).toBe('temperature:4:agreement');
    // A path with no map yet: nothing on its side, and a map on the other.
    layer.update({ map: null, agreement: true, countries: null, other });
    expect(show).toHaveBeenLastCalledWith(null, expect.any(Function));
    expect(dataset['climateProjection']).toBe('off');
    layer.update({ map, agreement: true, countries: null, other: null });
    expect(show).toHaveBeenLastCalledWith(expect.any(Function), null);
    expect(dataset['climateBeyond']).toBe('none');
    // Both paths at the same level: one painting, under the curtain.
    layer.update({ map, agreement: true, countries: null, other: map });
    expect(show.mock.lastCall).toHaveLength(1);
    expect(dataset['climateBeyond']).toBe('temperature:2:agreement');
    layer.update({ map, agreement: true, countries: null });
    expect(dataset['climateBeyond']).toBe('off');
  });

  it('says what there is to draw: a map on either side, or nothing', () => {
    const drawn = { agreement: true, countries: null };
    expect(projected(undefined, undefined, drawn)).toBeNull();
    expect(projected(undefined, null, drawn)).toBeNull();
    expect(projected(map, undefined, drawn)).toEqual({ map, ...drawn });
    expect(projected(undefined, map, drawn)).toEqual({ map: null, ...drawn, other: map });
    expect(projected(map, null, drawn)).toEqual({ map, ...drawn, other: null });
  });
});
