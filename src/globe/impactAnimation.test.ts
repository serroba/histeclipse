import { Group, MeshBasicMaterial, Texture } from 'three';
import { expect, it, vi } from 'vitest';

import { Playback } from './playback';

// Keep the actual impact and the stage's playback step. Only the glow needs a canvas.
vi.mock('./glowTexture', () => ({ glowTexture: () => new Texture() }));

const strike = {
  place: { latitude: 21, longitude: -89 },
  craterKm: 180,
  fromAzimuth: 45,
  angleDegrees: 60,
  worldwide: 1,
};

it('redraws a strike when its clock moves and lets the globe rest between moments', () => {
  const invalidate = vi.fn();
  const earth = new Group();
  const playback = new Playback({
    earth,
    pin: new MeshBasicMaterial(),
    dataset: {},
    resolution: () => ({ x: 390, y: 844 }),
    invalidate,
    cover: vi.fn(),
  });
  const impact = playback.playImpact({ ...strike, driven: true });
  expect(invalidate).toHaveBeenCalledTimes(1);
  expect(playback.step(0)).toBe(false);
  impact.at(30);
  expect(invalidate).toHaveBeenCalledTimes(2);
  expect(playback.step(1000)).toBe(false);
  expect(impact.playing()).toBe(true);
  impact.end();
  expect(invalidate).toHaveBeenCalledTimes(3);
  expect(playback.step(2000)).toBe(false);
  expect(earth.children).toHaveLength(0);

  // A strike running on the display's own frames still needs the next one.
  const free = playback.playImpact(strike);
  expect(playback.step(3000)).toBe(true);
  free.hold(true);
  expect(playback.step(4000)).toBe(false);
  free.hold(false);
  expect(playback.step(5000)).toBe(true);
  playback.dispose();
});
