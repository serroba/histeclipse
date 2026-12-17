import { describe, it, expect } from 'vitest';
import { coordinates } from './lineageWorld';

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
