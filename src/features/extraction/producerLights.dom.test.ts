// @vitest-environment happy-dom
import type { InstancedMesh } from 'three';
import { describe, expect, it } from 'vitest';

import { testHost } from './testHost';
import { producerLights } from './producerLights';

const glow = { at: [0, 0] as const, size: 0.3, tint: [1, 0.5, 0] as const };
const glint = { at: [10, 10] as const, size: 0.02 };

describe('producers’ lights on the globe (#2075)', () => {
  it('lights the ground and names the producers facing the reader, until off', () => {
    const globe = testHost();
    const layer = producerLights(globe.host);
    const mesh = (name: string) => globe.earth.getObjectByName(name) as InstancedMesh | undefined;
    const names = () => [...globe.container.querySelectorAll<HTMLElement>('.is-producer')];
    // Longitude 90 west faces a camera on the z axis; 90 east is behind.
    const producers = [
      { name: 'Near', at: [0, -90] as const, share: 0.4 },
      { name: 'Far', at: [0, 90] as const, share: 0.2 },
    ];
    layer.update({ glows: [glow], glints: [], producers });
    globe.frame();
    expect(mesh('extraction-glows')?.count).toBe(1);
    expect(names().map((name) => name.textContent)).toEqual(['Near 40%', 'Far 20%']);
    expect(names().map((name) => name.hidden)).toEqual([false, true]);
    // The mines load later: their mesh is made again to hold them; the same names are kept.
    const kept = names();
    layer.update({ glows: [glow], glints: [glint, glint], producers });
    expect(mesh('extraction-glints')?.count).toBe(2);
    expect(names()).toEqual(kept);
    layer.update(null);
    expect(names()).toEqual([]);
    expect(mesh('extraction-glows')?.visible).toBe(false);
    layer.dispose?.();
    expect(globe.container.children).toHaveLength(0);
  });

  it('names mines by name alone, after the countries, and again only when they change (#2078)', () => {
    const globe = testHost();
    const layer = producerLights(globe.host);
    const texts = (): (string | null)[] =>
      [...globe.container.querySelectorAll('.extraction-name')].map((name) => name.textContent);
    const producers = [{ name: 'Land', at: [0, -90] as const, share: 0.4 }];
    const pit = { name: 'Pit', at: [20, -90] as const };
    layer.update({ glows: [], glints: [], producers, mines: [pit] });
    expect(texts()).toEqual(['Land 40%', 'Pit']);
    const first = globe.container.querySelector('.is-mine');
    layer.update({ glows: [], glints: [], producers, mines: [pit] });
    expect(globe.container.querySelector('.is-mine')).toBe(first);
    layer.update({ glows: [], glints: [], producers, mines: [pit, { ...pit, name: 'Shaft' }] });
    expect(texts()).toEqual(['Land 40%', 'Pit', 'Shaft']);
    layer.update({ glows: [], glints: [], producers });
    expect(texts()).toEqual(['Land 40%']);
  });
});
