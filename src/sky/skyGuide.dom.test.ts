// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import type { SkyPlanets } from './skyPlanets';
import type { SkyFigures } from './skyFigures';
import { SkyNames } from './skyNames';

it('projects the tablet guide, clips it behind the viewer and clears it when changing scenes', () => {
  const layer = document.createElement('div');
  const sky = new SkyNames({
    layer,
    dataset: layer.dataset,
    screenPoint: (p) => (p.z < 0 ? [p.x / 40, p.y / 40] : null),
  });
  const draw = () => {
    sky.place({
      width: 600,
      height: 400,
      sun: null,
      planets: { labels: [], shareNames: vi.fn() } as unknown as SkyPlanets,
      figures: { placeNames: vi.fn() } as unknown as SkyFigures,
    });
    return layer.querySelector('polyline')?.getAttribute('points');
  };
  const north = { azimuth: 0, altitude: 0 };
  sky.setMarks([], [north, { ...north, altitude: 20 }]);
  expect(draw()).toMatch(/^300,200 300,/);
  sky.setMarks([], [north, { ...north, azimuth: 180 }]);
  expect(draw()).toBe('');
  expect(layer.querySelectorAll('svg')).toHaveLength(1);
  sky.setMarks([]);
  expect(draw()).toBe('');
});
