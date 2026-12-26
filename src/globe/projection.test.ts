import { PerspectiveCamera } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { createProjection } from './projection';

function lens() {
  const camera = new PerspectiveCamera(40, 1, 1, 100);
  const container = { clientWidth: 400, clientHeight: 800 } as HTMLElement;
  const invalidate = vi.fn();
  const projection = createProjection(camera, container, invalidate);
  projection.resize(true);
  return { camera, projection, invalidate };
}

describe('the view moved over, beyond what the panels ask (#2331)', () => {
  it('adds the shift to the offset that centres the view in the free space', () => {
    const { camera, projection } = lens();
    projection.setInsets({ top: 100, bottom: 40 }, true);
    expect(camera.view).toMatchObject({ offsetX: 0, offsetY: -30 });
    projection.setShift(12, -50);
    expect(camera.view).toMatchObject({ offsetX: 12, offsetY: -80, fullWidth: 400 });
    expect(projection.size).toEqual({ width: 400, height: 800 });
  });

  it('leaves a move of under a quarter of a pixel, but goes home exactly', () => {
    const { camera, projection, invalidate } = lens();
    projection.setShift(10, 10);
    const drawn = invalidate.mock.calls.length;
    projection.setShift(10.1, 10.2);
    expect(invalidate).toHaveBeenCalledTimes(drawn);
    expect(camera.view).toMatchObject({ offsetX: 10, offsetY: 10 });
    projection.setShift(0.1, 0.1);
    projection.setShift(0, 0);
    expect(camera.view).toMatchObject({ offsetX: 0, offsetY: 0 });
    const still = invalidate.mock.calls.length;
    projection.setShift(0, 0);
    expect(invalidate).toHaveBeenCalledTimes(still);
  });
});
