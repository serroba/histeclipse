/**
 * Things of a known size beside the cubes (#2075): the Eiffel Tower by those it can be measured
 * against, a bus and people by the small ones. Shapes only, in metres.
 */

import {
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
} from 'three';

import { BUS_LENGTH, PERSON_HEIGHT, TOWER_HEIGHT } from './sizes';

/** A level square: its middle, half its width and its height, metres. */
interface Square {
  readonly x: number;
  readonly z: number;
  readonly half: number;
  readonly y: number;
}

const CORNERS = [
  [-1, -1],
  [-1, 1],
  [1, 1],
  [1, -1],
] as const;

/** The four sides and the top of what narrows from one square to another, as loose triangles. */
function narrowing(from: Square, to: Square): readonly number[] {
  const corner = ({ x, z, half, y }: Square, i: number): readonly number[] => {
    const [cx, cz] = CORNERS[i % 4] ?? CORNERS[0];
    return [x + cx * half, y, z + cz * half];
  };
  const sides = CORNERS.flatMap((_, i) => [
    ...corner(from, i),
    ...corner(from, i + 1),
    ...corner(to, i + 1),
    ...corner(from, i),
    ...corner(to, i + 1),
    ...corner(to, i),
  ]);
  const top = [0, 1, 2, 0, 2, 3].flatMap((i) => corner(to, i));
  return [...sides, ...top];
}

const centred = (half: number, y: number): Square => ({ x: 0, z: 0, half, y });

/** One of the tower's four legs, from the ground to where they meet. */
function leg([sx, sz]: readonly [number, number]): readonly number[] {
  const at = (out: number, half: number, y: number): Square => ({
    x: sx * out,
    z: sz * out,
    half,
    y,
  });
  const stages = [at(50, 12.5, 0), at(27, 8, 57), at(14, 5.5, 115), at(4, 4, 190)] as const;
  const [ground, first, second, meet] = stages;
  return [...narrowing(ground, first), ...narrowing(first, second), ...narrowing(second, meet)];
}

/** The Eiffel Tower: four legs, its three platforms, and the aerials on top. */
export function tower(): Mesh {
  const parts = [
    ...CORNERS.flatMap(leg),
    ...narrowing(centred(36, 55), centred(36, 61)),
    ...narrowing(centred(20, 113), centred(20, 119)),
    ...narrowing(centred(8, 190), centred(4.5, 276)),
    ...narrowing(centred(7, 274), centred(7, 280)),
    ...narrowing(centred(2.5, 280), centred(0.5, TOWER_HEIGHT)),
  ];
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(parts, 3));
  geometry.computeVertexNormals();
  return new Mesh(
    geometry,
    new MeshStandardMaterial({ color: 0x5a4433, roughness: 0.9, side: DoubleSide }),
  );
}

const COATS = [0x24344a, 0x7a3b2e, 0x3d5a3d] as const;
const PEOPLE = 6;

/** A bus, and people waiting at its back end. */
export function busAndPeople(): Group {
  const group = new Group();
  const bus = new Mesh(
    new BoxGeometry(BUS_LENGTH, 3.1, 2.5),
    new MeshStandardMaterial({ color: 0xb5202a, roughness: 0.6 }),
  );
  bus.position.set(BUS_LENGTH / 2, 1.75, 0);
  const windows = new Mesh(
    new BoxGeometry(BUS_LENGTH - 0.6, 0.9, 2.56),
    new MeshStandardMaterial({ color: 0x1c2733, roughness: 0.3 }),
  );
  windows.position.set(BUS_LENGTH / 2, 2.4, 0);
  group.add(bus, windows);
  const body = new CapsuleGeometry(0.24, PERSON_HEIGHT - 0.48);
  for (let i = 0; i < PEOPLE; i += 1) {
    const person = new Mesh(
      body,
      new MeshStandardMaterial({ color: COATS[i % COATS.length] ?? COATS[0] }),
    );
    person.position.set(-1.4 - i * 1.1, PERSON_HEIGHT / 2, i % 2);
    group.add(person);
  }
  return group;
}
