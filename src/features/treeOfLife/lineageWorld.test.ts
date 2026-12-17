import { describe, it, expect } from 'vitest';
import { coordinates, worldFrame } from './lineageWorld';

describe('fossil geography', () => {
  it('keeps the flat map aligned with its equirectangular terrain', () => {
    const project = coordinates(360, 180, { flat: 1, longitude: 0 });
    expect(project({ longitude: -100, latitude: 40 })).toEqual([80, 50]);
    expect(project({ longitude: 180, latitude: -90 })).toEqual([360, 180]);
  });
  it('wraps at the date line and hides sites beyond the limb', () => {
    const project = coordinates(400, 400, { flat: 0, longitude: 179 });
    expect(project({ longitude: 179, latitude: 0 })).toEqual([200, 200]);
    expect(project({ longitude: -179, latitude: 0 })?.[0]).toBeCloseTo(206.42, 1);
    expect(project({ longitude: 0, latitude: 0 })).toBeNull();
    expect(project({ longitude: 179, latitude: 90 })?.[1]).toBeCloseTo(16);
  });
  it('reveals the far hemisphere as the globe unfolds', () => {
    const point = { longitude: 125, latitude: 20 };
    expect(coordinates(400, 350, { flat: 0.2, longitude: 0 })(point)).toBeNull();
    expect(coordinates(400, 300, { flat: 0.5, longitude: 0 })(point)?.[0]).toBeGreaterThan(200);
  });
});

it('folds from the current crop and brings it back from the same side of the date line', () => {
  const camera = { flat: 1, longitude: -173, expanded: true, crop: { x: 0.96, y: 0.31, zoom: 4 } };
  const point = { longitude: 165, latitude: 32 };
  const before = coordinates(388, 396, camera)(point);
  const after = coordinates(388, 396, { ...camera, flat: 0.999999 })(point);
  expect(after?.[0]).toBeCloseTo(before?.[0] ?? 0, 1);
  expect(after?.[1]).toBeCloseTo(before?.[1] ?? 0, 1);
  const mid = worldFrame(388, 396, { ...camera, flat: 0.5 });
  expect(Math.abs(mid.centre)).toBeGreaterThan(170);
  const end = worldFrame(388, 396, { ...camera, flat: 0 });
  expect(end.centre).toBeCloseTo(-173);
  expect(end.latitude).toBe(0);
  expect(end.radius).toBeCloseTo(388 * 0.46);
});

it('rotates the far pole into sight and keeps zoom centred on the camera target', () => {
  const view = { flat: 0, longitude: 170, latitude: 75, zoom: 2 };
  const project = coordinates(500, 500, view);
  expect(project({ longitude: 170, latitude: 75 })).toEqual([250, 250]);
  expect(project({ longitude: -10, latitude: 70 })?.[1]).toBeLessThan(250);
  expect(project({ longitude: 170, latitude: -30 })).toBeNull();
  expect(project({ longitude: 170, latitude: 90 })?.[1]).toBeCloseTo(
    250 - 460 * Math.sin(Math.PI / 12),
  );
  expect(worldFrame(500, 500, { ...view, flat: 0.1 }).pitch).toBeCloseTo(45);
});
