/**
 * Sagittarius A* close up, in the globe's own space at the Galaxy's centre: the black hole and
 * the stars seen going round it (`astro/starOrbits.ts`), each on its orbit, where it is in the
 * year given. The black hole is drawn to scale: its horizon a black ball 2GM/c² across its radius,
 * and round it its shadow and the ring of light bent about it, 2.6 times the horizon's radius, as
 * the Event Horizon Telescope saw it; from far off, where that is too small to see, a glow marks
 * it. Its name, and the nearest stars', are buttons.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  LinearFilter,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { horizonAu, KM_PER_AU, orbitPath, skyAxes, starAt } from '../../astro/starOrbits';
import type { SStars } from '../../data/sStars';
import { needing } from '../../globe/layerCapabilities';
import type { GlobeLayer } from '../../globe/layerHost';
import { placementMatrix, sunInModel } from './galaxyPlacement';
import { spaceLabels } from './spaceLabels';

type Triple = readonly [number, number, number];

/** The black hole and its stars in a year, with the Sun's J2000 km from Earth at the moment. */
export interface CentreInput {
  readonly stars: SStars;
  readonly year: number;
  readonly sunKm: Triple;
}

/** The three.js layer the Galaxy's view draws alone (`galaxyLayer.ts`). */
const GALAXY_ONLY = 1;

/** Points round each orbit. */
const STEPS = 256;
/** The stars named: those that go round quickest. */
const NAMED = new Set(['S2', 'S38', 'S55']);

const EARLY: Triple = [0.7, 0.82, 1];
const LATE: Triple = [1, 0.7, 0.45];
const UNKNOWN: Triple = [0.9, 0.9, 0.9];
const colourOf = (type: 'e' | 'l' | null): Triple =>
  type === 'e' ? EARLY : type === 'l' ? LATE : UNKNOWN;

/** The shadow's radius in the horizon's: √27 / 2, the photon sphere seen from afar. */
export const SHADOW = Math.sqrt(27) / 2;

/**
 * The matrix, as three.js keeps a Matrix4, carrying AU on the sky's axes at Sagittarius A*
 * (north, east, away from Earth) to the scene, the black hole at the Galaxy model's centre.
 */
export function centreMatrix(toScene: (km: Triple) => Triple, sunKm: Triple): number[] {
  const galaxy = placementMatrix(toScene, sunInModel(0), sunKm);
  const zero = toScene([0, 0, 0]);
  const axis = (unit: Triple): number[] => {
    const end = toScene([unit[0] * KM_PER_AU, unit[1] * KM_PER_AU, unit[2] * KM_PER_AU]);
    return [end[0] - zero[0], end[1] - zero[1], end[2] - zero[2], 0];
  };
  const [north, east, away] = skyAxes();
  return [...axis(north), ...axis(east), ...axis(away), ...galaxy.slice(12, 15), 1];
}

/** Every orbit's path as line segments, two ends each, AU; and their colours. */
export function orbitLines(stars: SStars): { positions: number[]; colours: number[] } {
  const positions: number[] = [];
  const colours: number[] = [];
  for (const star of stars.stars) {
    const path = orbitPath(star, stars.distanceKpc, STEPS);
    // The quickest stars' orbits brighter, the rest faint.
    const bright = NAMED.has(star.name) ? 0.55 : 0.18;
    const colour = colourOf(star.type).map((c) => c * bright);
    for (let k = 0; k < path.length - 1; k += 1) {
      positions.push(...(path[k] ?? [0, 0, 0]), ...(path[k + 1] ?? [0, 0, 0]));
      colours.push(...colour, ...colour);
    }
  }
  return { positions, colours };
}

/** A square picture, `size` across, each texel's colour and alpha from its distance from the
 * middle (1 at the edge's midpoints), smoothed between texels. */
function radialTexture(
  size: number,
  texel: (r: number) => readonly [number, number, number, number],
): DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const r = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2);
      data.set(
        texel(r).map((c) => Math.round(255 * Math.min(1, Math.max(0, c)))),
        (y * size + x) * 4,
      );
    }
  }
  const texture = new DataTexture(data, size, size);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * The black hole's picture, reaching twice its shadow's radius either way: the shadow black, and
 * round its edge the ring of light bent about the black hole, brightest just outside it and
 * fading outward, as the Event Horizon Telescope's picture shows it.
 */
export function ringTexture(size = 256): DataTexture {
  // Smoothed over a few texels, so the shadow's edge is round however near the camera comes.
  const step = (x: number): number => Math.min(1, Math.max(0, x));
  return radialTexture(size, (r) => {
    const out = r * 2;
    const shadow = 1 - step((out - 0.96) / 0.08);
    const ring =
      Math.exp(-(((out - 1.04) / 0.07) ** 2)) + 0.25 * Math.exp(-Math.max(0, out - 1) * 3);
    const light = ring * (1 - shadow);
    return [light, light * 0.6, light * 0.25, Math.max(shadow, Math.min(1, light * 1.5))];
  });
}

/** A round dot, soft at its edge, for the stars and the black hole's glow from afar. */
export function dotTexture(size = 32): DataTexture {
  return radialTexture(size, (r) => [1, 1, 1, 1 - Math.max(0, (r - 0.6) / 0.4)]);
}

function onGalaxyLayer<T extends Mesh | Points | LineSegments | Sprite>(object: T): T {
  object.frustumCulled = false;
  object.layers.enable(GALAXY_ONLY);
  return object;
}

/** The layer's things: the orbits, the stars, and the black hole's glow, horizon and ring. */
function centreObjects() {
  const blend = { transparent: true, depthWrite: false, blending: AdditiveBlending };
  const orbits = onGalaxyLayer(
    new LineSegments(new BufferGeometry(), new LineBasicMaterial({ vertexColors: true, ...blend })),
  );
  const starGeometry = new BufferGeometry();
  const stars = onGalaxyLayer(
    new Points(
      starGeometry,
      new PointsMaterial({
        size: 7,
        sizeAttenuation: false,
        vertexColors: true,
        map: dotTexture(),
        ...blend,
      }),
    ),
  );
  const glowGeometry = new BufferGeometry();
  glowGeometry.setAttribute('position', new BufferAttribute(new Float32Array(3), 3));
  const glow = onGalaxyLayer(
    new Points(
      glowGeometry,
      new PointsMaterial({
        size: 12,
        sizeAttenuation: false,
        color: 0xffa860,
        map: dotTexture(),
        ...blend,
      }),
    ),
  );
  const horizon = onGalaxyLayer(
    new Mesh(new SphereGeometry(1, 48, 24), new MeshBasicMaterial({ color: 0x000000 })),
  );
  const ring = onGalaxyLayer(
    new Sprite(new SpriteMaterial({ map: ringTexture(), transparent: true, depthWrite: false })),
  );
  return { orbits, starGeometry, stars, glow, horizon, ring };
}

export const centreLayer = needing(['holdPoint'], (host): GlobeLayer<CentreInput | null> => {
  const group = new Group();
  group.name = 'galactic-centre';
  group.matrixAutoUpdate = false;
  group.visible = false;
  group.layers.enable(GALAXY_ONLY);
  host.scene.add(group);
  const labels = spaceLabels(host, {
    className: 'centre-labels',
    labelClass: 'centre-space-name',
    testId: 'centre-labels',
    pickPrefix: 'galaxy',
  });
  const { orbits, starGeometry, stars, glow, horizon, ring } = centreObjects();
  group.add(orbits, glow, ring, horizon, stars);
  let built: SStars | null = null;

  function build(next: SStars): void {
    built = next;
    const lines = orbitLines(next);
    orbits.geometry.setAttribute(
      'position',
      new BufferAttribute(new Float32Array(lines.positions), 3),
    );
    orbits.geometry.setAttribute('color', new BufferAttribute(new Float32Array(lines.colours), 3));
    starGeometry.setAttribute(
      'position',
      new BufferAttribute(new Float32Array(next.stars.length * 3), 3),
    );
    starGeometry.setAttribute(
      'color',
      new BufferAttribute(new Float32Array(next.stars.flatMap((s) => [...colourOf(s.type)])), 3),
    );
    const radius = horizonAu(next.massMillionSuns);
    horizon.scale.setScalar(radius);
    // The sprite's picture reaches twice the shadow's radius either way.
    ring.scale.setScalar(radius * SHADOW * 4);
  }

  return {
    update(next) {
      const toScene = host.spaceToScene();
      if (next === null || toScene === null) {
        // Already hidden: nothing to let go of, and nothing to draw again.
        if (!group.visible) return;
        group.visible = false;
        labels.show(null, group.matrix);
        host.holdPoint('centre', null);
        host.requestRender();
        return;
      }
      if (built !== next.stars) build(next.stars);
      const { distanceKpc, massMillionSuns } = next.stars;
      const at = next.stars.stars.map((star) =>
        starAt(star, next.year, distanceKpc, massMillionSuns),
      );
      const positions = starGeometry.getAttribute('position') as BufferAttribute;
      at.forEach((point, index) => positions.setXYZ(index, ...point));
      positions.needsUpdate = true;
      group.matrix.fromArray(centreMatrix(toScene, next.sunKm));
      group.matrixWorldNeedsUpdate = true;
      group.visible = true;
      labels.show(
        [
          { key: 'centre-sgra', name: 'Sagittarius A*', at: [0, 0, 0] },
          ...next.stars.stars.flatMap((star, index) =>
            NAMED.has(star.name)
              ? [{ key: `centre-${star.name}`, name: star.name, at: at[index] ?? [0, 0, 0] }]
              : [],
          ),
        ],
        group.matrix,
      );
      host.holdPoint('centre', new Vector3().applyMatrix4(group.matrix));
      host.requestRender();
    },
  };
});
