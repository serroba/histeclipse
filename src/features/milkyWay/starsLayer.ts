/**
 * The stars round the Sun in 3D (`data/nearbyStars.ts`): the Hipparcos stars whose distances are
 * known, each at its place in space, so going out past the Solar System on the way to the Galaxy
 * passes among them, not through black. Near the Sun each is drawn as bright as it would look from
 * where the camera is (its absolute magnitude and its distance from the camera), so they make the
 * sky as seen from Earth. Farther out each is drawn as what was measured of it: its colour its
 * temperature, its size and glow the light it gives off (`starLight.ts`, #2338), the one drawing
 * passing into the other on the way. They are today's stars: in deep time, where they were then is not
 * known well enough, so they are not shown.
 */

import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial } from 'three';
import type { StarPoints } from '../../data/nearbyStars';
import type { LayerFactory, LayerHost } from '../../globe/layerHost';
import type { MeasuredMark } from './measuredMark';
import { crowding, lightBlend, roominess, type StarLight } from './starLight';
import { FRAGMENT, VERTEX } from './starsShader';
import type { TopicShown } from './topicLight';

/** The stars with what the view from outside draws of each: its colour and its light. */
export type LitStars = StarPoints &
  StarLight & {
    /** Each star's group on the chart (`starGroups.ts`): 1 to 4, or 0 for none. */
    readonly groups: Float32Array;
  };

type Triple = readonly [number, number, number];

/** Kilometres in a light-year (IAU: the Julian year at c). */
const KM_PER_LY = 9_460_730_472_580.8;
/** Kilometres in an Earth radius, the scene's unit. */
const KM_PER_RADIUS = 6378.137;
const RADII_PER_LY = KM_PER_LY / KM_PER_RADIUS;

/** Scene radii from Earth where the stars start to show (about 43 AU), and are all shown (210). */
const SHOWS_FROM = 1e6;
const SHOWN_BY = 5e6;
/** And where their file is asked for: a little before they show. */
const WANTED_FROM = 3e5;

/** The faintest a star is drawn, V magnitude as seen from the camera: about the naked eye's. */
const FAINTEST = 7;

/** The three.js layer the Galaxy's view draws alone (`galaxyLayer.ts`): the stars are on it too. */
const GALAXY_ONLY = 1;

/** How much of the stars to show with the camera `distance` Earth radii from Earth: 0 to 1. */
export function starsShown(distance: number): number {
  if (distance <= SHOWS_FROM) return 0;
  if (distance >= SHOWN_BY) return 1;
  return Math.log(distance / SHOWS_FROM) / Math.log(SHOWN_BY / SHOWS_FROM);
}

/**
 * The matrix from light-years about the Sun (J2000) to the scene, column by column as three.js
 * keeps a Matrix4, `toScene` being the scene's map from J2000 kilometres about Earth.
 */
export function starsMatrix(toScene: (km: Triple) => Triple, sunKm: Triple): number[] {
  const origin = toScene(sunKm);
  const axis = (index: number): number[] => {
    const at = toScene([
      sunKm[0] + (index === 0 ? KM_PER_LY : 0),
      sunKm[1] + (index === 1 ? KM_PER_LY : 0),
      sunKm[2] + (index === 2 ? KM_PER_LY : 0),
    ]);
    return [at[0] - origin[0], at[1] - origin[1], at[2] - origin[2], 0];
  };
  return [...axis(0), ...axis(1), ...axis(2), ...origin, 1];
}

/** The stars in space: their Sun's J2000 km from Earth at the moment, or null for none. */
export interface StarsInput {
  readonly sunKm: Triple;
  readonly nearby?: boolean;
  /** Whether Planetary systems is the open topic: its stars and their marks are then brighter. */
  readonly planets?: boolean;
  /** Whether the part they are of the Galaxy is marked from outside (`measuredMark.ts`). */
  readonly measured?: boolean;
  /** The kind of star lit, picked from the chart (#2341): its number, or 0 for none. */
  readonly lit?: number;
}

/** The stars for the Galaxy shown today: named with its nebulae, and marked from outside as the
 * part measured star by star unless the camera is at its centre. */
export function starsIn(
  sunKm: Triple,
  galaxy: {
    readonly nebulae: boolean;
    readonly atCentre: boolean;
    readonly lit?: number;
    readonly topic?: TopicShown | null;
  },
): StarsInput {
  const { nebulae: nearby, atCentre, lit = 0, topic } = galaxy;
  return { sunKm, nearby, planets: topic === 'planets', measured: !atCentre, lit };
}

/** The stars' points, for these stars, ready to place. */
function starCloud(stars: LitStars) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(stars.positions, 3));
  geometry.setAttribute('planetHost', new BufferAttribute(new Float32Array(stars.count), 1));
  geometry.setAttribute('absolute', new BufferAttribute(stars.absolute, 1));
  geometry.setAttribute('colour', new BufferAttribute(stars.colours, 3));
  geometry.setAttribute('deep', new BufferAttribute(stars.deep, 3));
  geometry.setAttribute('light', new BufferAttribute(stars.light, 1));
  geometry.setAttribute('kind', new BufferAttribute(stars.groups, 1));
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      radiiPerLy: { value: RADII_PER_LY },
      faintest: { value: FAINTEST },
      opacity: { value: 0 },
      pixelRatio: { value: Math.min(globalThis.devicePixelRatio || 1, 2) },
      byLight: { value: 0 },
      crowd: { value: 0 },
      roomy: { value: 0 },
      planets: { value: 0 },
      lit: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const points = new Points(geometry, material);
  points.name = 'nearby-stars';
  points.frustumCulled = false;
  points.visible = false;
  points.matrixAutoUpdate = false;
  points.layers.enable(GALAXY_ONLY);
  const uniform = (name: string) => material.uniforms[name] as { value: number };
  const [byLight, crowd, roomy] = [uniform('byLight'), uniform('crowd'), uniform('roomy')];
  // How far out the camera is, as each frame is drawn: three numbers, none worked out per star.
  points.onBeforeRender = (_renderer, _scene, camera) => {
    const lightYears = camera.position.length() / RADII_PER_LY;
    byLight.value = lightBlend(lightYears);
    crowd.value = crowding(lightYears);
    roomy.value = roominess(lightYears);
  };
  return { points, opacity: uniform('opacity'), planets: uniform('planets'), lit: uniform('lit') };
}

/** Tell the shader whether the stars with planets are lit, and which kind is: true if either changed. */
function relit(cloud: ReturnType<typeof starCloud>, planets: boolean, lit = 0): boolean {
  if (cloud.planets.value === Number(planets) && cloud.lit.value === lit) return false;
  cloud.planets.value = Number(planets);
  cloud.lit.value = lit;
  return true;
}

/**
 * The layer, with `want` to fetch the stars when the camera first goes far enough out to need
 * them (resolving null if they cannot be had: then none are drawn).
 */
export function starsLayer(
  want: () => Promise<LitStars | null>,
  markers?: (
    host: LayerHost,
    stars: StarPoints,
    cloud: Points,
  ) => (matrix: Points['matrix'] | null, planets: boolean) => void,
  measured?: (host: LayerHost) => MeasuredMark,
): LayerFactory<StarsInput | null> {
  return (host) => {
    const part = measured?.(host);
    let cloud: ReturnType<typeof starCloud> | null = null;
    let mark: ReturnType<NonNullable<typeof markers>> | undefined;
    let asked = false;
    let input: StarsInput | null = null;
    // Whether the stars are placed for the moment shown: none are drawn till they are.
    let placed = false;

    function place(): void {
      const toScene = host.spaceToScene();
      const matrix = input === null || toScene === null ? null : starsMatrix(toScene, input.sunKm);
      // The mark needs no star: it is drawn before their file arrives, too.
      part?.place(input?.measured === false ? null : matrix);
      placed = cloud !== null && matrix !== null;
      const planets = input?.planets === true;
      if (cloud === null || input === null || matrix === null) {
        mark?.(null, planets);
        return;
      }
      cloud.points.matrix.fromArray(matrix);
      cloud.points.matrixWorldNeedsUpdate = true;
      if (relit(cloud, planets, input.lit)) host.requestRender();
      mark?.(input.nearby === true ? cloud.points.matrix : null, planets);
    }

    function fade(): void {
      const distance = host.camera.position.length();
      if (!asked && input !== null && distance > WANTED_FROM) {
        asked = true;
        void want().then((stars) => {
          if (stars === null) return;
          cloud = starCloud(stars);
          part?.stars(stars);
          mark = markers?.(host, stars, cloud.points);
          host.scene.add(cloud.points);
          place();
          fade();
        });
      }
      if (cloud === null) return;
      const now = placed ? starsShown(distance) : 0;
      if (cloud.opacity.value === now && cloud.points.visible === now > 0) return;
      cloud.opacity.value = now;
      cloud.points.visible = now > 0;
      host.requestRender();
    }

    host.afterRender(fade);

    return {
      update(next) {
        input = next;
        place();
        fade();
      },
    };
  };
}
