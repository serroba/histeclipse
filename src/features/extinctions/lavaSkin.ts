/**
 * The flood lavas close up (#1577), as the snowball ice is (#1573): photographed lava, CC0 sets
 * from ambientCG (`histeclipse-pipeline lava-skin`), drawn on a shell over the ground where the
 * Earth shader's part (`lavaFlowsPart.ts`) draws the province's lava, fading in as the camera
 * comes down. Cooled basalt, ropy and dark, behind the fronts; crust split by glowing cracks at
 * the fronts and by the vents, as hot as the part says. At the vents themselves the crust is
 * open (#1667): molten lava with dark plates riding on it, breaking up outward into patches of
 * red-cracked crust over a wide band, then basalt. Far away the part's own drawing shows through,
 * unchanged. An illustration.
 *
 * The shell reads the part's uniforms (the same objects the part's layer sets) and, for where the
 * sea of the moment is, the ground's own uniforms: its material's are their prototype, looked up
 * by name each frame, so the deep-time maps the ground swaps in are the shell's too.
 */

import {
  Mesh,
  type Object3D,
  ShaderMaterial,
  SphereGeometry,
  type IUniform,
  type Texture,
} from 'three';

import type { LayerFactory } from '../../globe/layerHost';
import { loadSkin, SKIN_GLSL, SKIN_NOISE } from '../../globe/skin';
import { LAVA_FIELD, LAVA_FLOWS_PART } from './lavaFlowsPart';

/** The shell's radius, Earth radii: as the ice's, about 3 km up. */
export const LAVA_SKIN_RADIUS = 1.0005;
/** The skin's textures, as the pipeline writes them. */
export const LAVA_SKIN_FILES = ['lava-skin-detail.webp', 'lava-skin-normals.webp'] as const;

const VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec2 vUv;
  varying vec3 vLocal;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vLocal = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
    #include <logdepthbuf_vertex>
  }
`;

const FRAGMENT = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  // The ground's, for where its sea is: deep time's heights (as earthShader.ts reads them).
  uniform sampler2D paleoYounger;
  uniform sampler2D paleoOlder;
  uniform float paleoMix;
  uniform float paleoActive;
  uniform vec2 paleoGrid;
  uniform float seaDepth;
  uniform float landHeight;
  uniform sampler2D lavaDetail;
  uniform sampler2D lavaNormals;
  uniform float skinReady;
  varying vec2 vUv;
  varying vec3 vLocal;
  varying vec3 vWorld;
  ${LAVA_FIELD}
  ${SKIN_GLSL}
  ${SKIN_NOISE}

  float lavaElevation(sampler2D map, vec2 uv) {
    vec2 at = (uv * (paleoGrid - 1.0) + 0.5) / paleoGrid;
    float byte = texture2D(map, at).r * 255.0;
    return byte >= 127.5
      ? (byte - 127.5) / 127.5 * landHeight
      : -(127.5 - byte) / 127.5 * seaDepth;
  }

  void main() {
    #include <logdepthbuf_fragment>
    float away = distance(cameraPosition, vWorld);
    float near = skinReady * (1.0 - smoothstep(0.3, 0.9, away));
    if (near <= 0.0 || lavaCover <= 0.0) discard;
    vec3 n = normalize(vLocal);
    vec2 field = lavaField(n);
    float land = 1.0;
    if (paleoActive > 0.5) {
      float height = mix(lavaElevation(paleoYounger, vUv), lavaElevation(paleoOlder, vUv), paleoMix);
      land = smoothstep(-20.0, 0.0, height);
    }
    float cover = field.x * land * near;
    if (cover <= 0.01) discard;

    vec3 w = skinWeights(n);
    vec3 coarse = n * 15.0;
    vec3 middle = n * 150.0;
    vec3 fine = n * 1500.0;
    float middleIn = 1.0 - smoothstep(0.03, 0.3, away);
    float fineIn = 1.0 - smoothstep(0.004, 0.03, away);
    vec4 a = skinSides(lavaDetail, coarse, w);
    vec4 b = skinSides(lavaDetail, middle, w);
    vec4 c = skinSides(lavaDetail, fine, w);
    // How strongly the part glows here, 0 to 0.75: the same sum, so close up is never brighter.
    float flicker = 0.8 + 0.2 * sin(lavaTime * 9.0 + n.x * 40.0 + n.z * 31.0);
    float heat = clamp(field.y * lavaHeat * flicker, 0.0, 1.0);
    float strength = 0.75 * heat;
    float hot = smoothstep(0.1, 0.6, heat);
    // Shading about mid-grey, each scale over the last: the basalt's, or the hot crust's.
    float shade = mix(a.r, a.b, hot) - 0.5;
    shade += middleIn * (mix(b.r, b.b, hot) - 0.5);
    shade += 0.5 * fineIn * (mix(c.r, c.b, hot) - 0.5);
    vec3 bumped = skinNormal(lavaNormals, middleIn > 0.5 ? middle : coarse, n, w, hot);
    vec3 sun = skinSun(n);
    float relief = clamp((dot(bumped, sun) - dot(n, sun)) * 4.0, -1.0, 1.0);
    vec3 basalt = vec3(0.045, 0.042, 0.04) * max(0.3, 1.0 + 1.2 * shade + 0.5 * relief);
    // That glow carried by the crust's cracks alone, only its brightest where it is cooler: dull
    // red, orange only where hottest, as the part's.
    float cracks = mix(a.g, middleIn > 0.5 ? b.g : a.g, 0.6);
    vec3 glow = mix(vec3(0.6, 0.1, 0.03), vec3(0.95, 0.5, 0.12), heat * heat);
    float glowing = smoothstep(1.0 - 0.8 * strength, 1.0, cracks) * min(1.0, 2.5 * strength);
    // At the vents the crust is open (#1667): molten lava between dark plates, where the part's
    // heat is near its full, the edge broken into patches over a wide band, never a ring. Only
    // here is close up brighter than the far view, as a lava lake is beside its crust.
    vec3 q = n * 120.0;
    float patches = lobes(q, length(fwidth(q)));
    float molten = smoothstep(0.25, 0.8, heat + 0.6 * patches);
    float open = smoothstep(0.2, 0.55, cracks + 0.3 * molten);
    vec3 melt = mix(vec3(0.6, 0.08, 0.02), vec3(1.0, 0.5, 0.1), smoothstep(0.35, 0.8, cracks) * heat);
    vec3 plates = basalt * vec3(1.6, 0.9, 0.7);
    vec3 color = mix(mix(basalt, glow, glowing), mix(plates, melt, open), molten);
    gl_FragColor = vec4(color, cover);
    #include <colorspace_fragment>
  }
`;

/** The ground's uniforms, found by its mesh's name; none before the globe has one. */
function groundUniforms(scene: Object3D): Record<string, IUniform> {
  const earth = scene.getObjectByName('earth');
  return earth instanceof Mesh && earth.material instanceof ShaderMaterial
    ? earth.material.uniforms
    : {};
}

/** The lava's skin: shown while a province erupts (true), or not. */
export function lavaSkinLayer(base: string): LayerFactory<boolean> {
  return (host) => {
    const lavaDetail: IUniform<Texture | null> = { value: null };
    const lavaNormals: IUniform<Texture | null> = { value: null };
    const skinReady: IUniform<number> = { value: 0 };
    const own = { ...host.earthPart(LAVA_FLOWS_PART), lavaDetail, lavaNormals, skinReady };
    const uniforms = Object.assign(
      Object.create(groundUniforms(host.scene)) as Record<string, IUniform>,
      own,
    );
    const material = new ShaderMaterial({
      uniforms,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
    });
    const geometry = new SphereGeometry(LAVA_SKIN_RADIUS, 256, 128);
    const shell = new Mesh(geometry, material);
    shell.name = 'lava-skin';
    shell.visible = false;
    host.onEarth.add(shell);
    return {
      update(erupting) {
        shell.visible = erupting;
        host.container.dataset['lavaSkin'] = String(erupting);
        // The skin is fetched the first time there is lava to draw.
        if (erupting && lavaDetail.value === null) {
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
        host.requestRender();
      },
      dispose() {
        geometry.dispose();
        material.dispose();
        lavaDetail.value?.dispose();
        lavaNormals.value?.dispose();
        shell.removeFromParent();
      },
    };
  };
}
