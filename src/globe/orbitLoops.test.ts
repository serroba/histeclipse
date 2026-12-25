import { Scene, type LineBasicMaterial, type LineLoop } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { ORBITING, type Orbiting } from '../astro/planets';
import { createOrbitLoops, orbitsTogether } from './orbitLoops';

const square = [
  [1, 0, 0],
  [0, 1, 0],
  [-1, 0, 0],
  [0, -1, 0],
];

describe("the planets' orbits", () => {
  it('starts hidden, draws a loop for each, and takes them away', () => {
    const scene = new Scene();
    const orbits = createOrbitLoops(scene);
    expect(scene.children).toContain(orbits.group);
    expect(orbits.group.visible).toBe(false);
    const paths = Object.fromEntries(ORBITING.map((body) => [body, square])) as Record<
      Orbiting,
      number[][]
    >;
    orbits.set(paths);
    expect(orbits.group.visible).toBe(true);
    expect(orbits.group.children).toHaveLength(ORBITING.length);
    const first = orbits.group.children[0] as LineLoop;
    expect(first.geometry.getAttribute('position').count).toBe(4);
    orbits.set(paths);
    expect(orbits.group.children).toHaveLength(ORBITING.length);
    // Faded without being drawn again, and drawn again as faded.
    const opacity = () =>
      ((orbits.group.children[0] as LineLoop).material as LineBasicMaterial).opacity;
    const full = opacity();
    const kept = orbits.group.children[0];
    orbits.fade(0.5);
    expect(orbits.group.children[0]).toBe(kept);
    expect(opacity()).toBeCloseTo(full / 2);
    orbits.set(paths);
    expect(opacity()).toBeCloseTo(full / 2);
    orbits.set(null);
    expect(orbits.group.visible).toBe(false);
    expect(orbits.group.children).toHaveLength(0);
  });

  it('Given the zoom draws them, Then Pluto’s path comes and fades with them, and no moon’s', () => {
    const loops = { set: vi.fn(), fade: vi.fn() };
    const moons = { showAllPaths: vi.fn() };
    const dwarfs = { showPaths: vi.fn(), fadePaths: vi.fn() };
    const dataset: DOMStringMap = {};
    const stage = { invalidate: vi.fn() };
    const together = orbitsTogether(loops, moons, dwarfs, dataset, stage);
    const paths = Object.fromEntries(ORBITING.map((body) => [body, square])) as Record<
      Orbiting,
      number[][]
    >;
    together.setOrbits(paths, { strength: 1, moons: false });
    expect(dataset['orbits']).toBe('8');
    expect(moons.showAllPaths).toHaveBeenLastCalledWith(false);
    expect(dwarfs.showPaths).toHaveBeenLastCalledWith(true);
    together.setOrbits(paths, { strength: 0.5, moons: false });
    // Fainter, not built again.
    expect(loops.set).toHaveBeenCalledOnce();
    expect(loops.fade).toHaveBeenLastCalledWith(0.5);
    expect(dwarfs.fadePaths).toHaveBeenLastCalledWith(0.5);
    together.setOrbits(paths);
    expect(moons.showAllPaths).toHaveBeenLastCalledWith(true);
    together.setOrbits(null);
    expect(dataset['orbits']).toBe('off');
    expect(moons.showAllPaths).toHaveBeenLastCalledWith(false);
    expect(stage.invalidate).toHaveBeenCalledTimes(4);
  });
});
