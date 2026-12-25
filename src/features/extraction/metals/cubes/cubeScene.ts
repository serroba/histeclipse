/**
 * The cubes' plain (#2075), in metres: every metal's cube in a row, its growth marked on the two
 * faces the reader sees, with things of a known size beside them, under an evening sky. The meshes
 * are made once; a year only sizes them.
 */

import {
  AmbientLight,
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  Vector3,
  type Material,
  type Object3D,
  type Raycaster,
} from 'three';

import type { MetalId } from '../../../../data/metals';
import type { FloatingName } from '../../pieces';
import { LOOKS, type Minerals } from '../model';
import { cubeWords, edgeBy, rowOf, type Plot } from './cubeModel';
import { busAndPeople, tower } from './landmarks';
import { TOWER_HEIGHT, TOWERS_FROM } from './sizes';

const HAZE = 0xc9b9a4;
/** How far the plain and the sky reach, metres. */
const PLAIN = 80_000;
const SKY = 90_000;
/** The sky's colours, from the horizon up: height as a share of the way to the top. */
const SKY_COLOURS: readonly (readonly [number, string])[] = [
  [0, '#c9b9a4'],
  [0.06, '#5d7da3'],
  [0.4, '#12264a'],
  [1, '#050a16'],
];
/** How bright the metal of each marked year is, the oldest darkest. */
const SHADES = [0.42, 0.6, 0.8];

/** Pixels a name keeps from the screen's right edge, its own margin of half a letter in them. */
const ASIDE = 16;

export interface CubeScene {
  readonly scene: Scene;
  /** What moves with the camera, so its edge is never reached. */
  readonly sky: Object3D;
  /** Sizes the cubes for a year. */
  size(year: number): void;
  /** The names over them for a year, those of the picked cube first. */
  names(picked: MetalId, year: number): readonly FloatingName[];
  plotOf(id: MetalId): Plot;
  /** The cube a ray meets first. */
  hit(ray: Raycaster): MetalId | null;
  dispose(): void;
}

function skyDome(): Mesh {
  const geometry = new SphereGeometry(SKY, 24, 48);
  const position = geometry.getAttribute('position');
  const colours: number[] = [];
  const [low, high] = [new Color(), new Color()];
  for (let i = 0; i < position.count; i += 1) {
    const up = Math.max(0, position.getY(i) / SKY);
    const next = Math.max(
      1,
      SKY_COLOURS.findIndex(([at]) => at >= up),
    );
    const [from = 0, below = ''] = SKY_COLOURS[next - 1] ?? [];
    const [to = 1, above = ''] = SKY_COLOURS[next] ?? [];
    low.set(below).lerp(high.set(above), (up - from) / (to - from));
    colours.push(low.r, low.g, low.b);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  const paint = new MeshBasicMaterial({
    vertexColors: true,
    side: BackSide,
    fog: false,
    depthWrite: false,
  });
  return new Mesh(geometry, paint);
}

/** A shadow on the ground, away from the Sun, of a cube one metre a side. */
function shadow(): Mesh {
  const geometry = new BufferGeometry();
  const corners = [0, 0, -1, 1, 0, 0, 2.1, 0, -0.55, 0, 0, -1, 2.1, 0, -0.55, 1.1, 0, -1.55];
  geometry.setAttribute('position', new Float32BufferAttribute(corners, 3));
  const paint = new MeshBasicMaterial({
    color: 0x1a1410,
    transparent: true,
    opacity: 0.38,
    side: DoubleSide,
    depthWrite: false,
  });
  return new Mesh(geometry, paint);
}

function metal(id: MetalId, shade: number): MeshStandardMaterial {
  const [r, g, b] = LOOKS[id].tint;
  const paint = new MeshStandardMaterial({ roughness: 0.4, metalness: 0.2, side: DoubleSide });
  paint.color.setRGB(r * shade, g * shade, b * shade);
  return paint;
}

/** One cube: its block, its shadow, and its size in each marked year on the two faces seen. */
function cube(plot: Plot, block: BoxGeometry, face: PlaneGeometry) {
  const group = new Group();
  group.position.x = plot.x;
  const body = new Mesh(block, metal(plot.id, 1));
  body.name = plot.id;
  const cast = shadow();
  group.add(cast, body);
  const rings = plot.rings.map(({ year, edge }, i) => {
    const paint = metal(plot.id, SHADES[i] ?? 1);
    // Each a little proud of the one it is drawn on.
    const proud = plot.full * 0.002 * (plot.rings.length - i);
    // Each reaches the other at the corner they share.
    const front = new Mesh(face, paint);
    front.position.set((edge - proud) / 2, edge / 2, proud);
    const side = new Mesh(face, paint);
    side.rotation.y = -Math.PI / 2;
    side.position.set(-proud, edge / 2, (proud - edge) / 2);
    front.scale.set(edge + proud, edge, 1);
    side.scale.set(edge + proud, edge, 1);
    group.add(front, side);
    return { year, meshes: [front, side] };
  });
  return {
    group,
    body,
    size(edge: number, year: number): void {
      group.visible = edge > 0;
      body.scale.setScalar(Math.max(edge, 1e-6));
      body.position.set(edge / 2, edge / 2, -edge / 2);
      cast.scale.setScalar(Math.max(edge, 1e-6));
      cast.position.y = edge * 0.0008;
      for (const ring of rings) for (const mesh of ring.meshes) mesh.visible = ring.year < year;
    },
  };
}

/** What stands in front of a cube to measure it by, and its name, shown when the cube is picked. */
function measure({ id, full, x }: Plot): {
  readonly of: MetalId;
  readonly thing: Object3D;
  readonly name: FloatingName;
} {
  if (full >= TOWERS_FROM) {
    const thing = tower();
    // Left of the near corner, so all of the front face shows, even where it is the taller.
    const [left, front] = [x - 150, 64];
    thing.position.set(left, 0, front);
    const at = new Vector3(left, TOWER_HEIGHT * 1.05, front);
    return { of: id, thing, name: { text: 'Eiffel Tower', at, kind: 'is-measure', ends: true } };
  }
  const thing = busAndPeople();
  thing.position.set(x + full * 0.3, 0, 4);
  const at = new Vector3(x + full * 0.3, 5, 4);
  return { of: id, thing, name: { text: 'A city bus', at, kind: 'is-measure' } };
}

/** The names of the picked cube's marked years, each at the top of its square. */
function ringNames(plot: Plot, year: number): readonly FloatingName[] {
  return plot.rings
    .filter((ring) => ring.year < year)
    .map((ring) => ({
      text: `by ${String(ring.year)}`,
      at: new Vector3(plot.x + ring.edge * 0.5, ring.edge * 0.94, plot.full * 0.01),
      kind: 'is-ring',
    }));
}

function light(scene: Scene): void {
  const sun = new DirectionalLight(0xfff0d8, 3.1);
  sun.position.set(-0.55, 0.75, 0.9);
  scene.add(sun, new HemisphereLight(0xaac4ee, 0x8a7458, 1.1), new AmbientLight(0xffffff, 0.25));
}

function disposeAll(scene: Scene): void {
  scene.traverse((each) => {
    if (!(each instanceof Mesh)) return;
    (each.geometry as BufferGeometry).dispose();
    (each.material as Material).dispose();
  });
}

export function createCubeScene(minerals: Minerals): CubeScene {
  const scene = new Scene();
  scene.fog = new Fog(HAZE, 3_000, 45_000);
  const sky = skyDome();
  const plain = new Mesh(
    new CircleGeometry(PLAIN, 96),
    new MeshStandardMaterial({ color: 0x9a8468, roughness: 1 }),
  );
  plain.rotation.x = -Math.PI / 2;
  plain.position.y = -0.05;
  scene.add(sky, plain);
  light(scene);
  const block = new BoxGeometry(1, 1, 1);
  const face = new PlaneGeometry(1, 1);
  const plots = rowOf(minerals);
  const cubes = new Map(plots.map((plot) => [plot.id, cube(plot, block, face)] as const));
  const measures = plots.map(measure);
  scene.add(
    ...[...cubes.values()].map(({ group }) => group),
    ...measures.map(({ thing }) => thing),
  );

  const plotOf = (id: MetalId): Plot => {
    const plot = plots.find((each) => each.id === id);
    if (plot === undefined) throw new Error(`no cube of ${id}`);
    return plot;
  };
  /** A cube's own name, over its near top edge. */
  function own({ id, x }: Plot, picked: boolean, year: number): FloatingName {
    const edge = edgeBy(minerals, id, year);
    const at = new Vector3(x, edge * (picked ? 1.12 : 1.06), 0);
    const kind = picked ? 'is-now' : 'is-cube';
    return { text: cubeWords(minerals, id, year, picked), at, kind };
  }
  return {
    scene,
    sky,
    size(year) {
      for (const [id, each] of cubes) each.size(edgeBy(minerals, id, year), year);
    },
    names(picked, year) {
      const held = plotOf(picked);
      const others = plots.filter((plot) => plot !== held && edgeBy(minerals, plot.id, year) > 0);
      return [
        own(held, true, year),
        ...ringNames(held, year),
        ...others.map((plot) => own(plot, false, year)),
        ...measures.filter(({ of }) => of === picked).map(({ name }) => name),
      ].map((name) => ({ ...name, aside: ASIDE, inView: true }));
    },
    plotOf,
    hit(ray) {
      const bodies = [...cubes.values()].filter(({ group }) => group.visible);
      const [first] = ray.intersectObjects(
        bodies.map(({ body }) => body),
        false,
      );
      return plots.find(({ id }) => id === first?.object.name)?.id ?? null;
    },
    dispose() {
      disposeAll(scene);
    },
  };
}
