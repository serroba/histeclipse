/**
 * The stars round the Sun in 3D (`data/nearbyStars.ts`): the Hipparcos stars whose distances are
 * known, each at its place in space, so going out past the Solar System on the way to the Galaxy
 * passes among them, not through black. Each is drawn as bright as it would look from where the
 * camera is (its absolute magnitude and its distance from the camera), so from near the Sun they
 * make the sky as seen from Earth, and moving out, the near ones pass by and brighten while the
 * far ones gather round the Sun. They are today's stars: in deep time, where they were then is not
 * known well enough, so they are not shown.
 */

import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial } from 'three';
import type { StarPoints } from '../../data/nearbyStars';
import type { LayerFactory, LayerHost } from '../../globe/layerHost';

type Triple = readonly [number, number, number];

/** Kilometres in a light-year (IAU: the Julian year at c). */
const KM_PER_LY = 9_460_730_472_580.8;
/** Kilometres in an Earth radius, the scene's unit. */
const KM_PER_RADIUS = 6378.137;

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

const VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute float absolute;
  attribute float planetHost;
  attribute vec3 colour;
  uniform float radiiPerLy;
  uniform float faintest;
  uniform float opacity;
  uniform float pixelRatio;
  varying vec3 vColour;
  varying float vAlpha;
  void main() {
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    // Its V magnitude seen from the camera: absolute at 10 parsecs, 32.6 light-years.
    float lightYears = max(length(eye.xyz) / radiiPerLy, 1e-4);
    // log10 by log2: GLSL ES has no log10.
    float seen = absolute + 5.0 * 0.30103 * log2(lightYears / 32.615638);
    float bright = faintest - seen;
    vColour = colour;
    // Extend the faint tail by one magnitude among the nearby systems.
    // Keep the bright stars and the sky at the Solar System unchanged.
    float rangeLy = length(cameraPosition) / radiiPerLy;
    float extra = smoothstep(1.0, 10.0, rangeLy);
    vAlpha = clamp((bright + extra) / (2.5 + extra), 0.0, 1.0) * opacity;
    gl_PointSize = clamp(1.2 + 0.7 * bright, 1.0, 7.0) * pixelRatio;
    // A map of the enclosed catalogue, fading continuously into the galaxy.
    // Keep real positions, even when a ring or name has no room on screen.
    float radial = length(position) / max(1.,rangeLy);
    float local = extra * (1.-smoothstep(1800.,4600.,rangeLy));
    float depth = local * (1.-smoothstep(.75,1.65,radial));
    float density = mix(.42,.15,smoothstep(100.,1500.,rangeLy));
    float focus = 1.-smoothstep(.05,.55,abs(radial-.32));
    float host = planetHost * depth;
    // Faint background context persists while travelling through the neighbourhood.
    float context = local * (1.-smoothstep(120.,500.,length(position)));
    vColour = mix(colour,vec3(.37,.84,1.),host);
    vAlpha = max(vAlpha, opacity * max(.19*context,depth * mix(density,.62+.28*focus,planetHost)));
    gl_PointSize = max(gl_PointSize, pixelRatio * max(context*1.4,depth * (1.65+planetHost*(1.5+focus))));
    gl_Position = projectionMatrix * eye;
    if (vAlpha <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

const FRAGMENT = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  varying vec3 vColour;
  varying float vAlpha;
  void main() {
    #include <logdepthbuf_fragment>
    vec2 off = gl_PointCoord - vec2(0.5);
    float soft = 1.0 - smoothstep(0.15, 0.5, length(off));
    gl_FragColor = vec4(vColour * vAlpha * soft, 1.0);
  }
`;

/** The stars in space: their Sun's J2000 km from Earth at the moment, or null for none. */
export interface StarsInput {
  readonly sunKm: Triple;
  readonly nearby?: boolean;
}

/** The stars' points, for these stars, ready to place. */
function starCloud(stars: StarPoints) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(stars.positions, 3));
  geometry.setAttribute('planetHost', new BufferAttribute(new Float32Array(stars.count), 1));
  geometry.setAttribute('absolute', new BufferAttribute(stars.absolute, 1));
  geometry.setAttribute('colour', new BufferAttribute(stars.colours, 3));
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      radiiPerLy: { value: KM_PER_LY / KM_PER_RADIUS },
      faintest: { value: FAINTEST },
      opacity: { value: 0 },
      pixelRatio: { value: Math.min(globalThis.devicePixelRatio || 1, 2) },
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
  return { points, opacity: material.uniforms['opacity'] as { value: number } };
}

/**
 * The layer, with `want` to fetch the stars when the camera first goes far enough out to need
 * them (resolving null if they cannot be had: then none are drawn).
 */
export function starsLayer(
  want: () => Promise<StarPoints | null>,
  markers?: (
    host: LayerHost,
    stars: StarPoints,
    cloud: Points,
  ) => (matrix: Points['matrix'] | null) => void,
): LayerFactory<StarsInput | null> {
  return (host) => {
    let cloud: ReturnType<typeof starCloud> | null = null;
    let mark: ReturnType<NonNullable<typeof markers>> | undefined;
    let asked = false;
    let input: StarsInput | null = null;
    // Whether the stars are placed for the moment shown: none are drawn till they are.
    let placed = false;

    function place(): void {
      const toScene = host.spaceToScene();
      placed = cloud !== null && input !== null && toScene !== null;
      if (cloud === null || input === null || toScene === null) {
        mark?.(null);
        return;
      }
      cloud.points.matrix.fromArray(starsMatrix(toScene, input.sunKm));
      cloud.points.matrixWorldNeedsUpdate = true;
      mark?.(input.nearby === true ? cloud.points.matrix : null);
    }

    function fade(): void {
      const distance = host.camera.position.length();
      if (!asked && input !== null && distance > WANTED_FROM) {
        asked = true;
        void want().then((stars) => {
          if (stars === null) return;
          cloud = starCloud(stars);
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
