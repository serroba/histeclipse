/**
 * The planets' orbits, and Earth's (#379): drawn about the Sun in J2000 axes, turned with them.
 */

import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineLoop,
  type Scene,
} from 'three';

import { ORBITING, type Orbiting } from '../astro/planets';
import type { DwarfMeshes } from './dwarfMeshes';
import type { Globe, OrbitLook } from './globe';
import type { MoonMeshes } from './moonMeshes';
import { sceneFromKm } from './spaceFrame';

const ORBIT_COLOURS: Readonly<Record<Orbiting, string>> = {
  mercury: '#b8b2a8',
  venus: '#e3c98f',
  earth: '#6fa8ff',
  mars: '#d9774b',
  jupiter: '#d8b48a',
  saturn: '#e6d29a',
  uranus: '#9fd9de',
  neptune: '#5b7fe0',
};

export interface OrbitLoops {
  /** Placed at the Sun and turned to J2000 with the bodies. */
  readonly group: Group;
  /** Draw each orbit, a loop of heliocentric J2000 positions in km; null takes them away. */
  set(paths: Readonly<Record<Orbiting, readonly (readonly number[])[]>> | null): void;
  /** How strongly they show, 0 to 1, without drawing them again. */
  fade(strength: number): void;
}

/** An orbit's opacity in full. */
const OPACITY = 0.55;

/** The orbits, hidden until set, added to `scene`. */
export function createOrbitLoops(scene: Scene): OrbitLoops {
  const group = new Group();
  group.visible = false;
  scene.add(group);
  let loops: LineLoop<BufferGeometry, LineBasicMaterial>[] = [];
  let strength = 1;
  return {
    group,
    fade(next) {
      strength = next;
      for (const loop of loops) loop.material.opacity = OPACITY * strength;
    },
    set(paths) {
      for (const loop of loops) {
        group.remove(loop);
        loop.geometry.dispose();
        loop.material.dispose();
      }
      loops = [];
      group.visible = paths !== null;
      if (paths === null) return;
      for (const body of ORBITING) {
        const points = paths[body].flatMap(([x = 0, y = 0, z = 0]) => sceneFromKm([x, y, z]));
        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
        const loop = new LineLoop(
          geometry,
          new LineBasicMaterial({
            color: ORBIT_COLOURS[body],
            transparent: true,
            opacity: OPACITY * strength,
            depthWrite: false,
          }),
        );
        loops.push(loop);
        group.add(loop);
      }
    },
  };
}

/** In full, every moon's path with them. */
const IN_FULL: OrbitLook = { strength: 1, moons: true };

/**
 * The planets' orbits as the globe draws them, with what goes with them: every moon's path (#335),
 * where the look asks for them, and Pluto's (#1329). Built again only when the paths are new.
 */
export function orbitsTogether(
  loops: Pick<OrbitLoops, 'set' | 'fade'>,
  moonSystems: Pick<MoonMeshes, 'showAllPaths'>,
  dwarfs: Pick<DwarfMeshes, 'showPaths' | 'fadePaths'>,
  dataset: DOMStringMap,
  stage: { invalidate(): void },
): Pick<Globe, 'setOrbits'> {
  let drawn: Parameters<Globe['setOrbits']>[0] = null;
  return {
    setOrbits(paths, { strength, moons } = IN_FULL) {
      if (paths !== drawn) {
        loops.set(paths);
        dwarfs.showPaths(paths !== null);
        drawn = paths;
      }
      loops.fade(strength);
      dwarfs.fadePaths(strength);
      moonSystems.showAllPaths(paths !== null && moons);
      dataset['orbits'] = paths === null ? 'off' : String(ORBITING.length);
      stage.invalidate();
    },
  };
}
