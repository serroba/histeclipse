// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { galaxyModel } from '../../astro/galaxyModel';
import { WINDS } from '../../data/galaxyWinds';
import { windMap } from './windMap';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('a galaxy’s wind drawn over the Milky Way, for scale', () => {
  it('Given a canvas, Then every star of the model is drawn once, the young near the plane with a glow', () => {
    const fillRect = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      scale: vi.fn(),
      fillRect,
    } as unknown as RenderingContext);
    windMap();
    const { points } = galaxyModel();
    const glowing = points.filter(
      ({ population, height }) => population === 'young' && Math.abs(height) < 0.005,
    );
    expect(glowing.length).toBeGreaterThan(0);
    const widths = fillRect.mock.calls.map((call) => Number(call[2]));
    expect(widths.filter((width) => width === 4)).toHaveLength(glowing.length);
    expect(widths.filter((width) => width < 4)).toHaveLength(points.length);
  });

  it('Given no canvas to draw on, Then the wind is still drawn and told', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const map = windMap();
    const { figure } = map;
    map.show(WINDS.padma);
    expect(figure.querySelector('.wind-reach')?.getAttribute('r')).toBe(
      String(WINDS.padma.reachKpc * 22),
    );
    expect(figure.querySelector('svg')?.getAttribute('aria-label')).toMatch(
      /Padma’s wind reaches about [\d,]+ light-years from its centre/,
    );
    map.show(WINDS.neville);
    expect(figure.querySelector('svg')?.getAttribute('aria-label')).toContain('Neville’s wind');
  });
});
