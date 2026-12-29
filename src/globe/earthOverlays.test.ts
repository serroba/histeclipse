import type { IUniform } from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { ArrivalGrid } from '../data/dispersal';
import { EarthOverlays } from './earthOverlays';
import { DEEP_PAINT_ORDER, HISTORY_PAINT_ORDER } from './layerHost';

const calls: string[] = [];
// The map is a canvas: a stand-in here, its clearing and the settled land's painting recorded.
vi.mock('./empireCanvas', () => ({
  createEmpireCanvas: (share = 1) => ({ width: 2 * share, height: share }),
  clearOverlay: () => calls.push('clear'),
  paintSettled: (_canvas: unknown, _grid: unknown, ka: number) =>
    calls.push(`settled ${String(ka)}`),
}));

function overlays() {
  calls.length = 0;
  const uniforms: Record<string, IUniform> = {};
  const invalidate = vi.fn();
  const dataset: DOMStringMap = {};
  const made = new EarthOverlays({ uniforms: () => uniforms, invalidate, dataset });
  return { made, uniforms, invalidate, dataset };
}

const GRID = { columns: 1, rows: 1 } as unknown as ArrivalGrid;

describe('EarthOverlays', () => {
  it('paints history’s parts in order, each told whether the states are drawn over it', () => {
    const { made, uniforms, invalidate } = overlays();
    const states = made.history.add(HISTORY_PAINT_ORDER.states);
    const first = made.history.add(-1);
    first.show((_canvas, over) => calls.push(`first ${String(over)}`));
    expect(uniforms['empiresActive']?.value).toBe(1);
    expect(uniforms['overlayMap']?.value).toBe(made.texture);
    states.show((_canvas, over) => calls.push(`states ${String(over)}`));
    expect(calls).toEqual(['clear', 'first false', 'clear', 'first true', 'states true']);
    expect(invalidate).toHaveBeenCalledTimes(2);
  });

  it('turns a map off when nothing is left on it, without painting', () => {
    const { made, uniforms } = overlays();
    const slot = made.deep.add(DEEP_PAINT_ORDER.settled + 1);
    slot.show(() => calls.push('outline'));
    calls.length = 0;
    slot.show(null);
    expect(uniforms['iceOutlinesActive']?.value).toBe(0);
    expect(calls).toEqual([]);
  });

  it('keeps satellite imagery out of climate colours only while a projection is shown', () => {
    const { made, uniforms } = overlays();
    const projection = made.history.add(HISTORY_PAINT_ORDER.climateProjection);
    made.history.add(HISTORY_PAINT_ORDER.states).show(() => calls.push('states'));
    expect(uniforms['ownLight']?.value).toBe(0);
    projection.show(() => calls.push('projection'));
    expect(uniforms['ownLight']?.value).toBe(1);
    projection.show(null);
    expect(uniforms['ownLight']?.value).toBe(0);
    expect(uniforms['empiresActive']?.value).toBe(1);
  });

  it('keeps the lights at night as bright by day (#2081)', () => {
    const { made, uniforms } = overlays();
    const lights = made.history.add(HISTORY_PAINT_ORDER.nightLights);
    lights.show(() => calls.push('lights'));
    expect(uniforms['ownLight']?.value).toBe(1);
    lights.show(null);
    expect(uniforms['ownLight']?.value).toBe(0);
  });

  it('keeps the sea’s ice out of the colours of the fish landed (#2081)', () => {
    const { made, uniforms } = overlays();
    made.history.add(HISTORY_PAINT_ORDER.fishing).show(() => calls.push('fishing'));
    expect(uniforms['ownLight']?.value).toBe(1);
  });

  it('shades the settled land in whole thousands of years, once for each', () => {
    const { made, uniforms, dataset } = overlays();
    made.setSettled({ scenario: 'early', grid: GRID, ka: 44.6 });
    expect(dataset['settled']).toBe('early 45');
    expect(uniforms['iceOutlinesActive']?.value).toBe(1);
    made.setSettled({ scenario: 'early', grid: GRID, ka: 45.2 });
    expect(calls).toEqual(['clear', 'settled 45']);
    made.setSettled(null);
    expect(dataset['settled']).toBe('off');
    expect(uniforms['iceOutlinesActive']?.value).toBe(0);
  });
  it('paints history’s map a second time, coarser, where a part differs beyond a curtain (#2405)', () => {
    const { made, uniforms } = overlays();
    made.history.add(HISTORY_PAINT_ORDER.nations).show(() => calls.push('nations'));
    const projection = made.history.add(HISTORY_PAINT_ORDER.climateProjection);
    expect(made.twoSided).toBe(false);
    calls.length = 0;
    projection.show(
      (canvas) => calls.push(`low ${String(canvas.width)}`),
      (canvas) => calls.push(`high ${String(canvas.width)}`),
    );
    expect(made.twoSided).toBe(true);
    expect(calls).toEqual(['clear', 'nations', 'low 2', 'clear', 'nations', 'high 1']);
    // Each part of the frame is drawn with its own side's map.
    made.side(true);
    const other = uniforms['overlayMap']?.value as unknown;
    expect(other).not.toBe(made.texture);
    made.side(false);
    expect(uniforms['overlayMap']?.value).toBe(made.texture);
    // The same on both sides again: the second map is let go.
    projection.show((canvas) => calls.push(`low ${String(canvas.width)}`));
    expect(made.twoSided).toBe(false);
    made.side(true);
    expect(uniforms['overlayMap']?.value).toBe(made.texture);
  });

  it('tells the shader what each side of the curtain has on it', () => {
    const { made, uniforms } = overlays();
    const projection = made.history.add(HISTORY_PAINT_ORDER.climateProjection);
    // A path with no map yet on this side, and one with a map on the other.
    projection.show(null, () => calls.push('high'));
    // Nothing on this side changed: the shader's switches for it are as they were, off.
    expect(uniforms['empiresActive']?.value ?? 0).toBe(0);
    expect(uniforms['ownLight']?.value ?? 0).toBe(0);
    made.side(true);
    expect(uniforms['empiresActive']?.value).toBe(1);
    expect(uniforms['ownLight']?.value).toBe(1);
    made.side(false);
    expect(uniforms['empiresActive']?.value).toBe(0);
    expect(uniforms['ownLight']?.value).toBe(0);
    // And the reverse: nothing painted beyond the curtain.
    projection.show(() => calls.push('low'), null);
    made.side(true);
    expect(uniforms['empiresActive']?.value).toBe(0);
    made.side(false);
    expect(uniforms['empiresActive']?.value).toBe(1);
  });
  it('repaints only the side of the curtain whose map changed', () => {
    const { made } = overlays();
    const projection = made.history.add(HISTORY_PAINT_ORDER.climateProjection);
    const low = (): number => calls.push('low');
    const high = (): number => calls.push('high');
    const higher = (): number => calls.push('higher');
    projection.show(low, high);
    calls.length = 0;
    projection.show(low, higher);
    expect(calls).toEqual(['clear', 'higher']);
    calls.length = 0;
    projection.show(() => calls.push('lower'), higher);
    expect(calls).toEqual(['clear', 'lower']);
  });
});

it('refines only an uncovered map and releases detail on a curtain or exit', () => {
  const { made } = overlays();
  const coast = made.history.add(HISTORY_PAINT_ORDER.climateProjection);
  const above = made.history.add(HISTORY_PAINT_ORDER.states);
  const relief = vi.fn();
  const paint = Object.assign(vi.fn(), { relief });
  coast.show(paint);
  expect(made.relief).toBe(relief);
  above.show(() => undefined);
  expect(made.relief).toBeUndefined();
  above.show(null);
  expect(made.relief).toBe(relief);
  coast.show(paint, () => undefined);
  expect(made.relief).toBeUndefined();
  coast.show(null);
  expect(made.relief).toBeUndefined();
});
