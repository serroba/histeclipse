import {
  Box3,
  PerspectiveCamera,
  Raycaster,
  Vector2,
  Vector3,
  type Mesh,
  type Object3D,
} from 'three';
import { describe, expect, it, vi } from 'vitest';

import world from '../../../../../public/data/extraction/minerals.json';
import { METALS } from '../../../../data/metals';
import type { Minerals } from '../model';
import { createCubeScene } from './cubeScene';
import { edgeBy } from './cubeModel';
import { busAndPeople, tower } from './landmarks';
import { BUS_LENGTH, PERSON_HEIGHT, TOWER_HEIGHT } from './sizes';

const minerals = world as unknown as Minerals;
const boxOf = (thing: Object3D) => new Box3().setFromObject(thing);

describe('the cubes on their plain (#2075)', () => {
  it('draws each cube to the metre, standing on the ground, in every year', () => {
    const cubes = createCubeScene(minerals);
    for (const year of [1950, 1990, 2025]) {
      cubes.size(year);
      cubes.scene.updateMatrixWorld(true);
      for (const id of METALS) {
        const size = boxOf(cubes.scene.getObjectByName(id) as Mesh);
        const edge = edgeBy(minerals, id, year);
        expect(size.getSize(new Vector3()).toArray(), id).toEqual([
          expect.closeTo(edge, 3),
          expect.closeTo(edge, 3),
          expect.closeTo(edge, 3),
        ]);
        expect(size.min.y, id).toBeCloseTo(0);
        expect(size.min.x, id).toBeCloseTo(cubes.plotOf(id).x);
      }
    }
  });

  it('has no cube before its record, and marks only the years gone by', () => {
    const cubes = createCubeScene(minerals);
    cubes.size(1930);
    expect(cubes.scene.getObjectByName('steel')?.parent?.visible).toBe(false);
    const marked = () =>
      cubes.scene.getObjectByName('copper')?.parent?.children.filter(({ visible }) => visible)
        .length;
    // Its shadow and its block; then two faces more for each year marked.
    expect(marked()).toBe(2);
    cubes.size(1976);
    expect(marked()).toBe(6);
    expect(cubes.names('copper', 1976).map(({ text }) => text.split('\n')[0])).toEqual([
      'Copper: 280 m a side',
      'by 1950',
      'by 1975',
      expect.stringMatching(/^Gold: 15 m/),
      expect.stringMatching(/^Silver: /),
      expect.stringMatching(/^Cobalt: /),
      expect.stringMatching(/^Nickel: /),
      expect.stringMatching(/^Aluminium: /),
      expect.stringMatching(/^Steel: /),
      'Eiffel Tower',
    ]);
    expect(cubes.names('gold', 1930).at(-1)?.text).toBe('A city bus');
  });

  it('tells which cube is tapped', () => {
    const cubes = createCubeScene(minerals);
    cubes.size(2025);
    cubes.scene.updateMatrixWorld(true);
    const { x, full } = cubes.plotOf('copper');
    const camera = new PerspectiveCamera(42, 1, 1, 100_000);
    camera.position.set(x + full / 2, full / 2, 2000);
    camera.updateMatrixWorld();
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(0, 0), camera);
    expect(cubes.hit(ray)).toBe('copper');
    ray.setFromCamera(new Vector2(0, 0.9), camera);
    expect(cubes.hit(ray)).toBeNull();
  });

  it('measures them against things of their true size', () => {
    expect(boxOf(tower()).max.y).toBeCloseTo(TOWER_HEIGHT);
    expect(boxOf(tower()).min.y).toBeCloseTo(0);
    expect(boxOf(tower()).getSize(new Vector3()).x).toBeCloseTo(125);
    const [bus, , person] = busAndPeople().children;
    expect(bus && boxOf(bus).getSize(new Vector3()).x).toBeCloseTo(BUS_LENGTH);
    expect(person && boxOf(person).getSize(new Vector3()).y).toBeCloseTo(PERSON_HEIGHT);
  });

  it('lets go of what it made', () => {
    const cubes = createCubeScene(minerals);
    const dispose = vi.spyOn((cubes.scene.getObjectByName('gold') as Mesh).geometry, 'dispose');
    cubes.dispose();
    expect(dispose).toHaveBeenCalled();
    expect(() => cubes.plotOf('tin' as 'gold')).toThrow('no cube of tin');
  });
});
