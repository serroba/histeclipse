/**
 * The dwarf planets as bodies in the space view (#1329): Pluto at its true size, turned as the
 * IAU has it turn, wearing its colour until New Horizons' map arrives, lit by the Sun, with its
 * path round the Sun drawn when the Sun is in view. Charon goes round it with the other moons
 * (`moonMeshes.ts`), placed at it.
 */

import {
  BufferGeometry,
  DataTexture,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineLoop,
  Matrix4,
  Mesh,
  type Quaternion,
  RGBAFormat,
  type Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  Vector3,
} from 'three';

import {
  DWARF_PLANETS,
  dwarfPosition,
  type DwarfOrbit,
  type DwarfOrbits,
  type DwarfPlanet,
} from '../astro/dwarfPlanets';
import { apply, type Matrix3 } from '../astro/matrix';
import { DWARF_COLOURS, dwarfAxes, dwarfRadius } from './dwarfLook';
import { pathMoments } from './moonLook';
import { PLANET_FRAGMENT, PLANET_VERTEX } from './planetMeshes';
import { sceneFromKm, toScene } from './spaceFrame';

/** Points along a drawn path round the Sun. */
const PATH_POINTS = 256;
/** Days a drawn path holds: its shape turns by a degree in some fifteen thousand years. */
const PATH_HOLDS = 3652.5;

export interface DwarfMeshes {
  readonly meshes: Readonly<Record<DwarfPlanet, Mesh>>;
  /** The orbits to place them by; null hides them. */
  setOrbits(orbits: DwarfOrbits | null): void;
  /**
   * Place them at `jdTT` (TT): the Sun at `sunKm` from Earth (J2000 km) and at `sun` in the
   * scene; `toEarthFixed` turns J2000 into Earth-fixed axes, `j2000ToScene` J2000 directions
   * in scene axes into the scene's. Null hides them.
   */
  place(
    jdTT: number,
    at: {
      readonly sunKm: readonly [number, number, number];
      readonly toEarthFixed: Matrix3;
      readonly sun: Vector3;
      readonly j2000ToScene: Quaternion;
    } | null,
  ): void;
  /** Draw their paths round the Sun, or not. */
  showPaths(shown: boolean): void;
  /** How strongly the paths show, 0 to 1. */
  fadePaths(strength: number): void;
  /** How many paths are drawn. */
  pathsShown(): number;
  /** Whether they are placed: their orbits in, and the Sun. */
  ready(): boolean;
  /** Wrap one in its mission's map; null goes back to its colour. */
  setMap(dwarf: DwarfPlanet, map: Texture | null): void;
}

/** A path's opacity in full. */
const PATH_OPACITY = 0.25;

function colourTexture(hex: string): DataTexture {
  const value = Number.parseInt(hex.slice(1), 16);
  const texture = new DataTexture(
    new Uint8Array([(value >> 16) & 255, (value >> 8) & 255, value & 255, 255]),
    1,
    1,
    RGBAFormat,
  );
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** A dwarf planet's mesh, wearing `map` and lit towards `toSun`; hidden until placed. */
function dwarfMesh(name: DwarfPlanet, map: { value: Texture }, toSun: Vector3): Mesh {
  const mesh = new Mesh(
    new SphereGeometry(dwarfRadius(name), 64, 32),
    new ShaderMaterial({
      uniforms: { map, toSun: { value: toSun } },
      vertexShader: PLANET_VERTEX,
      fragmentShader: PLANET_FRAGMENT,
    }),
  );
  mesh.name = name;
  mesh.visible = false;
  return mesh;
}

/** A path round the Sun, drawn faintly, its points set when it is drawn. */
function pathLine(): LineLoop<BufferGeometry, LineBasicMaterial> {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(new Float32Array(PATH_POINTS * 3), 3),
  );
  return new LineLoop(
    geometry,
    new LineBasicMaterial({
      color: '#c8d2e0',
      transparent: true,
      opacity: PATH_OPACITY,
      depthWrite: false,
    }),
  );
}

/** Draw a dwarf planet's path round the Sun, one lap from `jdTT`. */
function drawPath(
  line: LineLoop<BufferGeometry, LineBasicMaterial>,
  orbit: DwarfOrbit,
  jdTT: number,
): void {
  const attribute = line.geometry.getAttribute('position');
  for (const [k, days] of pathMoments(orbit, jdTT, PATH_POINTS).entries()) {
    attribute.setXYZ(k, ...sceneFromKm(dwarfPosition(orbit, jdTT + days)));
  }
  attribute.needsUpdate = true;
  line.geometry.computeBoundingSphere();
}

/** Draw again each path last drawn more than PATH_HOLDS days from `jdTT`. */
function drawDue(
  lines: ReadonlyMap<DwarfPlanet, LineLoop<BufferGeometry, LineBasicMaterial>>,
  drawnAt: Map<DwarfPlanet, number>,
  orbits: DwarfOrbits,
  jdTT: number,
): void {
  for (const [name, line] of lines) {
    if (Math.abs((drawnAt.get(name) ?? -Infinity) - jdTT) <= PATH_HOLDS) continue;
    drawPath(line, orbits[name], jdTT);
    drawnAt.set(name, jdTT);
  }
}

/** Turn a dwarf planet's mesh as the IAU has it turn at `jdTT`, seen from `distanceKm`. */
function turn(
  mesh: Mesh,
  dwarf: DwarfPlanet,
  jdTT: number,
  distanceKm: number,
  j2000ToScene: Quaternion,
): void {
  const { pole, prime } = dwarfAxes(dwarf, jdTT, distanceKm);
  const x = new Vector3(...toScene(prime));
  const y = new Vector3(...toScene(pole));
  const z = new Vector3().crossVectors(x, y);
  mesh.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
  mesh.quaternion.premultiply(j2000ToScene);
}

export function createDwarfMeshes(scene: Scene): DwarfMeshes {
  const toSun = new Map<DwarfPlanet, Vector3>();
  const maps = new Map<DwarfPlanet, { value: Texture }>();
  const colours = new Map<DwarfPlanet, Texture>();
  // The paths ride in a group at the Sun, turned as J2000 is in the scene.
  const paths = new Group();
  paths.visible = false;
  scene.add(paths);
  const lines = new Map<DwarfPlanet, LineLoop<BufferGeometry, LineBasicMaterial>>();
  const drawnAt = new Map<DwarfPlanet, number>();
  const meshes = Object.fromEntries(
    DWARF_PLANETS.map((name) => {
      const colour = colourTexture(DWARF_COLOURS[name]);
      const map = { value: colour as Texture };
      const direction = new Vector3(1, 0, 0);
      colours.set(name, colour);
      maps.set(name, map);
      toSun.set(name, direction);
      lines.set(name, pathLine());
      return [name, dwarfMesh(name, map, direction)];
    }),
  ) as unknown as Record<DwarfPlanet, Mesh>;
  scene.add(...Object.values(meshes));
  paths.add(...lines.values());

  let orbits: DwarfOrbits | null = null;
  let lastPlacing: Parameters<DwarfMeshes['place']> | null = null;
  let pathsWanted = false;
  function drawPaths(jdTT: number): void {
    if (orbits !== null) drawDue(lines, drawnAt, orbits, jdTT);
  }

  return {
    meshes,
    setOrbits(next) {
      orbits = next;
      drawnAt.clear();
      if (lastPlacing !== null) this.place(...lastPlacing);
    },
    setMap(dwarf, map) {
      const uniform = maps.get(dwarf);
      const colour = colours.get(dwarf);
      if (uniform === undefined || colour === undefined) return;
      uniform.value = map ?? colour;
    },
    ready() {
      return orbits !== null && lastPlacing !== null && lastPlacing[1] !== null;
    },
    showPaths(shown) {
      pathsWanted = shown;
      paths.visible = shown && this.ready();
      if (paths.visible && lastPlacing !== null) drawPaths(lastPlacing[0]);
    },
    fadePaths(strength) {
      for (const line of lines.values()) line.material.opacity = PATH_OPACITY * strength;
    },
    pathsShown() {
      return paths.visible ? lines.size : 0;
    },
    place(jdTT, at) {
      lastPlacing = [jdTT, at];
      const placed = orbits !== null && at !== null;
      for (const name of DWARF_PLANETS) meshes[name].visible = placed;
      paths.visible = placed && pathsWanted;
      if (orbits === null || at === null) return;
      paths.position.copy(at.sun);
      paths.quaternion.copy(at.j2000ToScene);
      for (const name of DWARF_PLANETS) {
        const mesh = meshes[name];
        const [hx, hy, hz] = dwarfPosition(orbits[name], jdTT);
        const km = [at.sunKm[0] + hx, at.sunKm[1] + hy, at.sunKm[2] + hz] as const;
        mesh.position.set(...sceneFromKm(apply(at.toEarthFixed, km)));
        // Turned as it was when the light now seen left it.
        turn(mesh, name, jdTT, Math.hypot(...km), at.j2000ToScene);
        toSun.get(name)?.copy(at.sun).sub(mesh.position).normalize();
      }
      if (paths.visible) drawPaths(jdTT);
    },
  };
}
