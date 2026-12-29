import { Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { enceladusPlume } from './enceladusPlume';
import { moonRadius } from './moonLook';

describe('Enceladus’s ice jets', () => {
  it('builds the plume on the first visit and hides it when leaving', () => {
    const moon = new Mesh();
    const show = enceladusPlume(moon);
    show(false);
    expect(moon.children).toHaveLength(0);
    show(true);
    const plume = moon.children[0];
    expect(plume?.visible).toBe(true);
    show(false);
    expect(plume?.visible).toBe(false);
    show(true);
    expect(moon.children).toHaveLength(1);
    expect(moon.children[0]).toBe(plume);
    expect(plume?.visible).toBe(true);
  });

  it('anchors the spray at the south polar surface and spreads it above the limb', () => {
    const moon = new Mesh();
    enceladusPlume(moon)(true);
    const plume = moon.children.find((child): child is Mesh => child instanceof Mesh);
    if (!plume) throw new Error('Missing plume');
    const positions = plume.geometry.getAttribute('position');
    const radius = moonRadius('enceladus');
    const point = new Vector3();
    let nearest = Infinity;
    let highest = 0;
    let northmost = -Infinity;
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).divideScalar(radius);
      nearest = Math.min(nearest, point.length());
      highest = Math.max(highest, -point.y);
      northmost = Math.max(northmost, point.y);
    }
    expect(nearest).toBeCloseTo(1, 6);
    expect(northmost).toBeLessThan(-0.95);
    expect(highest).toBeGreaterThan(1.5);
  });
});
