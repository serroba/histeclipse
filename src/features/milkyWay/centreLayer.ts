/**
 * Sagittarius A* close up, in the globe's own space at the Galaxy's centre: the black hole and
 * the stars seen going round it (`astro/starOrbits.ts`), each on its orbit, where it is in the
 * year given. The black hole is drawn to scale, by the light it bends (`lensing.ts`): the sky
 * all round it is taken from where it is, and each ray from the camera that passes near it is
 * followed past it, so what is behind it is seen bent into arcs and rings, and the rays that pass
 * within 2.6 times its horizon's radius fall in: its black shadow, ringed with light as the Event
 * Horizon Telescope saw it. From far off, where that is too small to see, a glow marks it. The
 * telescope's picture can be laid over it, as seen from Earth, at its own scale on the sky. Its
 * name, and the nearest stars', are buttons.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CubeCamera,
  DataTexture,
  DoubleSide,
  LinearFilter,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  SphereGeometry,
  Vector3,
  WebGLCubeRenderTarget,
} from 'three';
import { horizonAu, KM_PER_AU, orbitPath, skyAxes, starAt } from '../../astro/starOrbits';
import type { SStars } from '../../data/sStars';
import { needing } from '../../globe/layerCapabilities';
import type { GlobeLayer, LayerHost } from '../../globe/layerHost';
import { placementMatrix, sunInModel } from './galaxyPlacement';
import { photoMatrix, pictureOnce } from './ehtPicture';
import { centreStretchAt } from './centreWayIn';
import { WIDTH_PER_DISTANCE } from './cluster/clusterWayIn';
import { lensMaterial, placeLens } from './lensing';
import { spaceLabels } from './spaceLabels';

type Triple = readonly [number, number, number];

/**
 * The black hole and its stars in a year, with the Sun's J2000 km from Earth at the moment; and
 * the Event Horizon Telescope's picture to lay over it, its address, or none.
 */
export interface CentreInput {
  readonly stars: SStars;
  readonly year: number;
  readonly sunKm: Triple;
  readonly photo?: string | null;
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

/** How far out, in the horizon's radius, the bent light is drawn, faded out over its outer
 * third: past it, light bent by less than 2° is drawn straight, sharper than the sky taken. */
const REACH = 60;

/** The least time between takings of the sky round the black hole, ms. */
const RETAKE_MS = 1000;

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

/** A round dot, soft at its edge, for the stars and the black hole's glow from afar. */
export function dotTexture(size = 32): DataTexture {
  return radialTexture(size, (r) => [1, 1, 1, 1 - Math.max(0, (r - 0.6) / 0.4)]);
}

function onGalaxyLayer<T extends Mesh | Points | LineSegments>(object: T): T {
  object.frustumCulled = false;
  object.layers.enable(GALAXY_ONLY);
  return object;
}

/** The sky all round the black hole, taken from where it is: what its light bends. */
function skyAround(): CubeCamera {
  // Fine enough that the stars, seen through it across the whole view up close, stay points.
  const cube = new CubeCamera(1e4, 1e16, new WebGLCubeRenderTarget(1024));
  // Only what the Galaxy's view draws: its stars and the black hole's, not the Solar System's.
  for (const camera of cube.children) camera.layers.set(GALAXY_ONLY);
  return cube;
}

/** The layer's things: the orbits, the stars, the black hole's glow, its bent light, and the
 * telescope's picture. */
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
  const cube = skyAround();
  const lens = onGalaxyLayer(
    new Mesh(new SphereGeometry(1, 48, 24), lensMaterial(cube.renderTarget.texture, REACH)),
  );
  // Over everything else the layer draws: it shows what is behind the black hole, bent.
  lens.renderOrder = 10;
  const photo = onGalaxyLayer(
    new Mesh(
      new PlaneGeometry(1, 1),
      new MeshBasicMaterial({
        transparent: true,
        // Added to the light under it: the picture's black is no light, so the model shows there.
        blending: AdditiveBlending,
        opacity: 0.9,
        side: DoubleSide,
        depthTest: false,
        depthWrite: false,
      }),
    ),
  );
  photo.renderOrder = 11;
  photo.matrixAutoUpdate = false;
  photo.visible = false;
  return { orbits, starGeometry, stars, glow, cube, lens, photo };
}

type CentreObjects = ReturnType<typeof centreObjects>;

/**
 * Takes the sky round the black hole again after it changes, once the frame is drawn: no more
 * than once a second while the stars play, the Galaxy's stars drawn six times each time;
 * the last change is always taken. Its own light is left out of it.
 */
function skyTaker(
  host: LayerHost<'captureAround'>,
  group: Group,
  { cube, lens, glow, photo }: CentreObjects,
): { changed(): void } {
  const centre = new Vector3();
  const axis = new Vector3();
  let stale = false;
  let taken = -Infinity;
  let later: ReturnType<typeof setTimeout> | null = null;
  host.afterRender(() => {
    if (!stale || !group.visible) return;
    // Six views of the Galaxy are costly during the dive. At over 1,000 AU
    // the shadow is still smaller than a pixel on a phone.
    centre.setFromMatrixPosition(group.matrix);
    const au = axis.setFromMatrixColumn(group.matrix, 0).length();
    if (host.camera.position.distanceTo(centre) > 1000 * au) return;
    const wait = taken + RETAKE_MS - performance.now();
    if (wait > 0) {
      later ??= setTimeout(() => {
        later = null;
        host.requestRender();
      }, wait);
      return;
    }
    stale = false;
    taken = performance.now();
    const shown = photo.visible;
    [lens.visible, glow.visible, photo.visible] = [false, false, false];
    cube.position.copy(centre);
    cube.updateMatrixWorld();
    host.captureAround(cube);
    [lens.visible, glow.visible, photo.visible] = [true, true, shown];
    host.requestRender();
  });
  return {
    changed() {
      stale = true;
    },
  };
}

/** The orbits and stars of `stars` made, the bent light and picture sized for them. */
function build(
  { orbits, starGeometry, lens, photo }: CentreObjects,
  group: Group,
  stars: SStars,
): void {
  const lines = orbitLines(stars);
  orbits.geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array(lines.positions), 3),
  );
  orbits.geometry.setAttribute('color', new BufferAttribute(new Float32Array(lines.colours), 3));
  starGeometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array(stars.stars.length * 3), 3),
  );
  starGeometry.setAttribute(
    'color',
    new BufferAttribute(new Float32Array(stars.stars.flatMap((s) => [...colourOf(s.type)])), 3),
  );
  const horizon = horizonAu(stars.massMillionSuns);
  lens.scale.setScalar(horizon * REACH);
  // Where the black hole is from the camera, worked out as each frame is drawn.
  lens.onBeforeRender = (_renderer, _scene, camera) => {
    placeLens(lens.material, group.matrix, horizon, camera);
  };
  photo.matrix.copy(photoMatrix(stars.distanceKpc));
}

/** Told how wide the view is, AU, and what holds it; null once the black hole is left. */
type Seen = (au: number | null, container: HTMLElement) => void;

/** Tell `seen` how wide the view is whenever that changes. */
function widthTeller(
  host: Pick<LayerHost, 'camera' | 'container' | 'afterRender'>,
  group: Group,
  seen: Seen,
) {
  const centre = new Vector3();
  const axis = new Vector3();
  let told: number | null = null;
  const { dataset } = host.container;
  function tell(): void {
    if (!group.visible) {
      if (told === null) return;
      told = null;
      delete dataset['centre'];
      seen(null, host.container);
      return;
    }
    const off = host.camera.position.distanceTo(centre.setFromMatrixPosition(group.matrix));
    const wide = (off / axis.setFromMatrixColumn(group.matrix, 0).length()) * WIDTH_PER_DISTANCE;
    if (told !== null && Math.abs(wide / told - 1) < 1e-3) return;
    told = wide;
    dataset['centre'] = centreStretchAt(wide)?.id ?? '';
    seen(wide, host.container);
  }
  host.afterRender(tell);
  return tell;
}

export const centreLayer = (seen: Seen) =>
  needing(['holdPoint', 'captureAround'], (host): GlobeLayer<CentreInput | null> => {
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
    const objects = centreObjects();
    const { orbits, starGeometry, stars, glow, lens, photo } = objects;
    group.add(orbits, glow, stars, lens, photo);
    const picture = pictureOnce(photo);
    let built: SStars | null = null;
    const sky = skyTaker(host, group, objects);
    const tell = widthTeller(host, group, seen);

    function showPhoto(address: string | null | undefined): void {
      const shown = address !== null && address !== undefined;
      photo.visible = shown;
      if (shown) {
        picture(address, () => {
          host.requestRender();
        });
      }
    }

    function hide(): void {
      // Already hidden: nothing to let go of, and nothing to draw again.
      if (!group.visible) return;
      group.visible = false;
      labels.show(null, group.matrix);
      host.holdPoint('centre', null);
      tell();
      host.requestRender();
    }

    return {
      update(next) {
        const toScene = host.spaceToScene();
        if (next === null || toScene === null) {
          hide();
          return;
        }
        if (built !== next.stars) {
          built = next.stars;
          build(objects, group, next.stars);
        }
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
        showPhoto(next.photo);
        sky.changed();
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
        tell();
        host.requestRender();
      },
    };
  });
