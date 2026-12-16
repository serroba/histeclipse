/**
 * Earth cooling, close up (#1730): after the giant impact, a skin over the whole globe draws the
 * surface as `coolingModel.ts` says it is, and a shell of cloud over it the steam.
 *
 * - The magma ocean churns, bright, with dark rafts of crust riding on it; the rafts grow and
 *   merge as it freezes, over a wide patchy band, never a line (the edge thins into patches).
 * - The crust is photographed basalt (the lava skin's CC0 ambientCG sets, #1577), its cracks
 *   glowing red, dimming as it cools.
 * - The ocean gathers in patches that spread and join as the steam rains out, hot and dark at
 *   first, a deep blue once mild, with a few islands of invented shape, as many as the land model
 *   on the rail gives then.
 * - The cloud, thick steam lit orange by the melt through its gaps, thins as it rains out to a
 *   haze, and breaks up as the carbon dioxide is drawn down.
 *
 * The values move to each new moment over about a second of real time, so a stage that takes a
 * sliver of the clock (the rain, a few thousand years) is still seen to happen; at once for a reader
 * who asks for less motion, for whom the melt and the clouds stand still too. An illustration.
 *
 * A layer on the globe's host: `globe.addLayer(coolingSkin)`, given the surface and
 * the share of land, or null.
 *
 * Three.js glue, covered by the Playwright suite.
 */

import { Mesh, ShaderMaterial, SphereGeometry, type IUniform, type Texture } from 'three';

import type { LayerFactory } from '../../globe/layerHost';
import { boiled } from './oceanBoiling';
import { LAVA_SKIN_FILES, loadSkin, SKIN_GLSL, SKIN_NOISE, SKIN_RADIUS } from '../../globe/skin';
import type { Surface } from './coolingModel';

/** The cloud shell's radius, Earth radii: high enough to read as a layer over the ground. */
export const CLOUD_RADIUS = 1.015;
/** How long the drawing takes to reach a new moment, seconds of real time: about this, eased. */
const SETTLE_SECONDS = 0.8;

/**
 * How long an ocean-boiling impact plays on the skin, seconds of real time (#1732), a late frame
 * counted as a fifth of a second: a stall as the impact strikes (a slow machine compiling its
 * effect) would otherwise end the boiling before it is ever drawn (#1459).
 */
const BOIL_SECONDS = 5;

/**
 * What the skin is given: the surface, the share of it that is land once it is ocean, and the
 * ocean-boiling impact last passed, by its number (#1732): a new one plays its boiling and rain
 * back over `BOIL_SECONDS` of real time, a few thousand years being a sliver of the clock.
 */
export interface Cooling {
  readonly surface: Surface;
  readonly land: number;
  readonly boil?: number | null;
}

const VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 vLocal;
  varying vec3 vWorld;
  void main() {
    vLocal = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
    #include <logdepthbuf_vertex>
  }
`;

/**
 * GLSL: `octaves(p, count)`, the skins' value noise (`SKIN_NOISE`) summed over a few octaves, about
 * ±0.5. Fewer than `lobes`' seven, and no fading below a pixel: this skin fills the screen, and
 * software-drawn GPUs (and slow phones) slowed the clock with seven (#1730). Its octaves stay
 * coarse enough not to sparkle at the clock's distances.
 */
const FEW_OCTAVES = /* glsl */ `
  float octaves(vec3 p, int count) {
    float sum = 0.0;
    float size = 0.5;
    for (int octave = 0; octave < 3; octave++) {
      if (octave >= count) break;
      sum += size * (skinValue(p) - 0.5);
      p *= 2.7;
      size *= 0.5;
    }
    return sum;
  }
`;

const SURFACE = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform sampler2D lavaDetail;
  uniform sampler2D lavaNormals;
  uniform float skinReady;
  uniform float melt;
  uniform float heat;
  uniform float ocean;
  uniform float warmth;
  uniform float land;
  uniform float churn;
  varying vec3 vLocal;
  varying vec3 vWorld;
  ${SKIN_GLSL}
  ${SKIN_NOISE}

  ${FEW_OCTAVES}

  void main() {
    #include <logdepthbuf_fragment>
    vec3 n = normalize(vLocal);
    float away = distance(cameraPosition, vWorld);
    vec3 w = skinWeights(n);
    // The photographed basalt at three scales, each fading in as the camera comes down.
    vec3 coarse = n * 6.0;
    vec3 middle = n * 40.0;
    vec3 fine = n * 300.0;
    float middleIn = 1.0 - smoothstep(0.15, 0.8, away);
    float fineIn = 1.0 - smoothstep(0.02, 0.15, away);
    vec4 a = mix(vec4(0.5), skinSides(lavaDetail, coarse, w), skinReady);
    vec4 b = mix(vec4(0.5), skinSides(lavaDetail, middle, w), skinReady);
    vec4 c = mix(vec4(0.5), skinSides(lavaDetail, fine, w), skinReady);

    // The melt churning: cells drifting, slowly turning over.
    vec3 drift = vec3(churn * 0.021, churn * 0.013, -churn * 0.017);
    float cells = octaves(n * 4.0 + drift, 3);
    float swirl = octaves(n * 14.0 - drift * 2.0, 3);
    float rafts = cells + 0.5 * swirl;
    // Crust where the field stands above a level set by how much is still melt: a wide band, so
    // rafts appear as patches, grow, and join.
    float level = mix(-0.4, 0.4, melt);
    float crust = smoothstep(level - 0.12, level + 0.12, rafts);

    // Only while there is melt to streak: the noise is the costly part, on a slow GPU.
    float streaks = 0.0;
    if (melt > 0.0) streaks = octaves(n * 60.0 + drift * 4.0, 2);
    vec3 hotMelt = mix(vec3(0.5, 0.06, 0.01), vec3(1.0, 0.6, 0.14), smoothstep(-0.3, 0.35, swirl + 0.6 * streaks));
    // The melt dulls as it cools, but stays brighter than any crust.
    vec3 molten = hotMelt * mix(0.55, 1.0, heat);

    float shade = a.r - 0.5 + middleIn * (b.r - 0.5) + 0.5 * fineIn * (c.r - 0.5);
    vec3 bumped = skinNormal(lavaNormals, middleIn > 0.5 ? middle : coarse, n, w, 0.0);
    vec3 sun = skinSun(n);
    float relief = clamp((dot(bumped, sun) - dot(n, sun)) * 4.0, -1.0, 1.0);
    vec3 basalt = vec3(0.05, 0.045, 0.042) * max(0.3, 1.0 + 1.2 * shade + 0.5 * mix(0.0, relief, skinReady));
    // Its cracks glow as hot as it still is; the rafts' rims glow brightest, where melt meets crust.
    float cracks = mix(a.g, middleIn > 0.5 ? b.g : a.g, 0.6);
    float glowing = smoothstep(1.0 - 0.8 * heat, 1.0, cracks) * min(1.0, 2.5 * heat);
    vec3 glow = mix(vec3(0.55, 0.08, 0.02), vec3(0.95, 0.45, 0.1), heat * heat);
    float rim = 4.0 * crust * (1.0 - crust) * heat;
    vec3 rock = mix(basalt, glow, max(glowing, rim * 0.8));
    vec3 color = mix(molten, rock, crust);

    // The ocean: it gathers first where the ground lies lowest, in patches that spread and join.
    // Only once there is water.
    float wet = 0.0;
    float swell = 0.0;
    vec3 water = vec3(0.0);
    if (ocean > 0.0) {
      float low = 0.5 + octaves(n * 7.0 + 3.1, 3) + 0.35 * octaves(n * 23.0 + 7.7, 2);
      float isle = octaves(n * 5.0 + 11.3, 2);
      // A few islands, as large a share as the land model gives (about this, from the noise).
      float islands = smoothstep(0.42 - 2.0 * land, 0.47 - 2.0 * land, isle);
      wet = smoothstep(-0.12, 0.12, ocean * 1.3 - low) * (1.0 - islands);
      swell = octaves(n * 120.0, 2);
      vec3 deep = mix(vec3(0.008, 0.03, 0.085), vec3(0.035, 0.045, 0.04), warmth);
      water = deep * (1.0 + 0.35 * swell);
      // Steam off the hot water, in wisps that drift.
      float wisps = smoothstep(0.0, 0.5, octaves(n * 12.0 + drift * 3.0, 2)) * warmth;
      water = mix(water, vec3(0.5, 0.5, 0.48), 0.3 * wisps);
    }
    // Lit from over the reader's shoulder: rock and water shaded, the water glinting; the melt
    // glows by itself.
    vec3 up = normalize(vWorld);
    vec3 view = normalize(cameraPosition - vWorld);
    vec3 light = normalize(view + vec3(-0.5, 0.6, 0.2));
    float lit = 0.45 + 0.75 * max(dot(up, light), 0.0);
    float glint = pow(max(dot(reflect(-light, up), view), 0.0), 24.0) * (0.3 + 0.7 * (1.0 + swell));
    color = mix(color, color * lit, crust * (1.0 - glowing));
    water = water * lit + vec3(0.25, 0.24, 0.2) * glint * 0.5;
    color = mix(color, water, wet);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

const CLOUD = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform float steam;
  uniform float heat;
  uniform float melt;
  uniform float outgas;
  uniform float churn;
  varying vec3 vLocal;
  varying vec3 vWorld;
  ${SKIN_NOISE}
  ${FEW_OCTAVES}

  void main() {
    #include <logdepthbuf_fragment>
    vec3 n = normalize(vLocal);
    vec3 drift = vec3(churn * 0.05, 0.0, churn * 0.03);
    float puffs = octaves(n * 3.0 + drift, 3) + 0.5 * octaves(n * 9.0 - drift * 1.7, 2);
    // Covered where the puffs stand above a level the steam sets: thick steam, nearly all.
    float level = mix(0.7, -0.05, steam);
    float cover = smoothstep(level - 0.15, level + 0.2, puffs);
    // Steam venting from the melt and young crust in plumes, Earth's own water (#1732): scattered
    // vents, each a puff that swells and fades as the melt churns, patchy rather than a sheet.
    float plumes = 0.0;
    if (outgas > 0.0) {
      vec3 ventAt = n * 30.0 + vec3(0.0, churn * 0.12, 0.0);
      float vents = smoothstep(0.1, 0.22, octaves(ventAt, 2));
      float pulse = 0.6 + 0.4 * sin(churn * 1.7 + 40.0 * octaves(n * 5.0, 1));
      plumes = vents * pulse * outgas;
      cover = max(cover, plumes);
    }
    vec3 view = normalize(cameraPosition - vWorld);
    float edge = pow(1.0 - abs(dot(normalize(vWorld), view)), 3.0);
    // Close down, the cloud clears so the ground can be seen.
    float away = distance(cameraPosition, vWorld);
    float near = smoothstep(0.02, 0.25, away);
    float alpha =
      clamp(cover * mix(0.3, 0.75, steam) + edge * 0.35 * steam + 0.5 * plumes, 0.0, 0.9) * near;
    if (alpha < 0.01) discard;
    // Steam over the melt is warmed by it, orange-grey; white once the melt has crusted over.
    vec3 white = mix(vec3(0.86, 0.85, 0.83), vec3(0.62, 0.36, 0.24), heat * 0.7) * (0.75 + 0.4 * puffs);
    // Lit from below by the melt where the cloud is thin.
    vec3 under = vec3(0.95, 0.38, 0.1) * heat * (0.4 + 0.6 * melt);
    vec3 color = mix(white, under, 0.6 * (1.0 - cover) * min(1.0, heat * 1.5));
    // The plumes white, lit hot at their feet.
    color = mix(color, vec3(1.0, 0.98, 0.95), 0.8 * plumes);
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

/** The values the skin draws, eased towards each new moment's. */
const DRAWN = ['melt', 'heat', 'steam', 'ocean', 'warmth', 'outgas'] as const;
type Drawn = (typeof DRAWN)[number];

/** The two shells, the ground's and the cloud's, drawn with `uniforms`. */
function shells(uniforms: Record<string, IUniform>): {
  readonly ground: Mesh<SphereGeometry, ShaderMaterial>;
  readonly cloud: Mesh<SphereGeometry, ShaderMaterial>;
} {
  const ground = new Mesh(
    new SphereGeometry(SKIN_RADIUS, 256, 128),
    new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: SURFACE }),
  );
  const cloud = new Mesh(
    new SphereGeometry(CLOUD_RADIUS, 128, 64),
    new ShaderMaterial({
      uniforms,
      vertexShader: VERTEX,
      fragmentShader: CLOUD,
      transparent: true,
      depthWrite: false,
    }),
  );
  ground.name = 'cooling-skin';
  cloud.name = 'cooling-cloud';
  ground.visible = false;
  cloud.visible = false;
  return { ground, cloud };
}

/**
 * Easing `values` towards a surface over frames, `churn` running with the time between them (a
 * late frame counted as a fifth of a second); at once, and still, with `lessMotion`. `drawn` is
 * told after each frame.
 */
function createEasing(
  values: Record<Drawn, IUniform<number>>,
  churn: IUniform<number>,
  lessMotion: MediaQueryList,
  drawn: (boiling: boolean) => void,
): { toward(surface: Surface | null, boil?: number | null): void; stop(): void } {
  let target: Surface | null = null;
  // The boiling playing: which, and how far through it the frames have come, seconds.
  let boil: { readonly id: number; played: number } | null = null;
  let last: number | null = null;
  let frame: number | null = null;
  const settle = (now: number): void => {
    frame = null;
    if (target === null) return;
    const seconds = last === null ? 0 : Math.min(0.2, (now - last) / 1000);
    last = now;
    if (!lessMotion.matches) churn.value += seconds;
    const keep = lessMotion.matches ? 0 : Math.exp(-seconds / (SETTLE_SECONDS / 3));
    if (boil !== null) boil.played += seconds;
    const through = boil === null ? 1 : boil.played / BOIL_SECONDS;
    const toward = through < 1 ? boiled(target, Math.max(0, through)) : target;
    let moving = through < 1;
    for (const name of DRAWN) {
      const to = toward[name];
      const at = values[name].value;
      values[name].value = Math.abs(to - at) < 1e-3 ? to : to + (at - to) * keep;
      moving ||= values[name].value !== to;
    }
    drawn(through < 1);
    if (moving) frame = requestAnimationFrame(settle);
  };
  const stop = (): void => {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  };
  return {
    toward(surface, passed = null) {
      if (surface === null) {
        target = null;
        last = null;
        boil = null;
        stop();
        return;
      }
      // A boiling newly passed plays; moved back before it, it stops. Never with less motion.
      if (passed === null || lessMotion.matches) boil = null;
      else if (boil?.id !== passed) boil = { id: passed, played: 0 };
      // Shown afresh: straight to the moment, not eased in from the last time it was shown.
      if (target === null) for (const name of DRAWN) values[name].value = surface[name];
      target = surface;
      // Already easing: its own frames carry it there.
      if (frame === null) settle(performance.now());
    },
    stop,
  };
}

export function coolingSkinLayer(base: string): LayerFactory<Cooling | null> {
  return (host) => {
    const lavaDetail: IUniform<Texture | null> = { value: null };
    const lavaNormals: IUniform<Texture | null> = { value: null };
    const skinReady: IUniform<number> = { value: 0 };
    const churn: IUniform<number> = { value: 0 };
    const land: IUniform<number> = { value: 0 };
    const values = Object.fromEntries(DRAWN.map((name) => [name, { value: 0 }])) as Record<
      Drawn,
      IUniform<number>
    >;
    const { ground, cloud } = shells({
      ...values,
      lavaDetail,
      lavaNormals,
      skinReady,
      churn,
      land,
    });
    host.onEarth.add(ground, cloud);
    const easing = createEasing(
      values,
      churn,
      window.matchMedia('(prefers-reduced-motion: reduce)'),
      (boiling) => {
        host.container.dataset['coolingBoil'] = boiling ? 'on' : 'off';
        host.requestRender();
      },
    );

    return {
      update(cooling) {
        ground.visible = cooling !== null;
        cloud.visible = cooling !== null;
        host.container.dataset['coolingSkin'] = cooling?.surface.stage ?? 'off';
        if (cooling === null) host.container.dataset['coolingBoil'] = 'off';
        if (cooling !== null) land.value = cooling.land;
        // The skin is fetched the first time there is a surface to draw.
        if (cooling !== null && lavaDetail.value === null) {
          const [detail, normals] = loadSkin(
            [`${base}textures/${LAVA_SKIN_FILES[0]}`, `${base}textures/${LAVA_SKIN_FILES[1]}`],
            () => {
              skinReady.value = 1;
              host.requestRender();
            },
          );
          lavaDetail.value = detail;
          lavaNormals.value = normals;
        }
        easing.toward(cooling?.surface ?? null, cooling?.boil ?? null);
        host.requestRender();
      },
      dispose() {
        easing.stop();
        for (const shell of [ground, cloud]) {
          shell.geometry.dispose();
          shell.material.dispose();
          shell.removeFromParent();
        }
        lavaDetail.value?.dispose();
        lavaNormals.value?.dispose();
      },
    };
  };
}

/** The cooling skin, for the site's own base. */
export const coolingSkin = coolingSkinLayer(import.meta.env.BASE_URL);
