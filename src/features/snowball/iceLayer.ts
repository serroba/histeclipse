/**
 * A snowball's ice on the globe (#1548): ice from each pole, softly edged, reaching toward the
 * equator as far as the moment says, out to the edge of the snowball the reader has chosen. Drawn
 * on a shell just above the ground, its own material, so it has samplers the Earth shader lacks.
 *
 * Far away it is the ice deep time's sketch draws (#1567): swells, cracks with lit rims, dust in
 * the tropics late in the freeze. Closer, it takes on a skin as games texture terrain (#1573):
 * photographed snow and ice (CC0 sets, `histeclipse-pipeline ice-skin`), projected from three
 * sides so neither the poles nor the date line show a seam, at three scales that fade in as the
 * camera comes down (a tile ≈ 210 km, 21 km, 2 km), lit through their normal maps. Snow covers
 * most of it; across the inner tropics, where sublimation exceeds snowfall, bare marine ice
 * (Hoffman et al. 2017). An illustration. A layer on the globe's host: `globe.addLayer(...)`.
 */

import { Mesh, ShaderMaterial, SphereGeometry, type Texture } from 'three';

import type { LayerFactory } from '../../globe/layerHost';
import { ICE_SURFACE, iceDetailTexture } from '../../globe/iceShader';
import { ICE_SKIN_FILES, loadSkin, SKIN_GLSL, SKIN_NOISE, SKIN_RADIUS } from '../../globe/skin';

/** The ice at a moment: how far each cap reaches from its pole, degrees; and its dust, 0–1. */
export interface IceMoment {
  readonly reach: number;
  readonly dust: number;
}

/** The degrees from its pole a snowball's ice reaches, its edge at `edge` latitude (<0: none). */
export function capDegrees(edge: number, share: number): number {
  return (90 - Math.max(0, edge)) * Math.min(1, Math.max(0, share));
}

/** How wide the rim thins, degrees of latitude. */
const RIM = 12;

const VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 vLocal;
  varying vec3 vWorldNormal;
  varying vec3 vWorld;
  void main() {
    vLocal = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
    #include <logdepthbuf_vertex>
  }
`;

const FRAGMENT = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform float reach;
  uniform sampler2D iceDetail;
  uniform sampler2D skinDetail;
  uniform sampler2D skinNormals;
  uniform float skinReady;
  varying vec3 vLocal;
  varying vec3 vWorldNormal;
  varying vec3 vWorld;
  vec3 srgb(vec3 c) { return pow(c, vec3(2.2)); }
  ${ICE_SURFACE}

  ${SKIN_GLSL}
  ${SKIN_NOISE}

  void main() {
    #include <logdepthbuf_fragment>
    vec3 n = normalize(vLocal);
    float latitude = degrees(asin(clamp(n.y, -1.0, 1.0)));
    float longitude = atan(-n.z, n.x);
    vec2 uv = vec2(longitude / 6.283185307179586 + 0.5, latitude / 180.0 + 0.5);
    // Covered poleward of the edge, thinning toward it over a wide rim into patches, so as it
    // advances and retreats no line sweeps the globe (#1582); none past the edge, so a
    // waterbelt stays open. Frozen over, everywhere: the last of the tropics closes over in
    // the last 2° of reach.
    float edge = 90.0 - reach;
    vec3 lobed = n * 6.0;
    float thin = (abs(latitude) - edge) / ${RIM.toFixed(1)} - 0.3 + 0.6 * lobes(lobed, length(fwidth(lobed)));
    float cover = abs(latitude) < edge ? 0.0 : smoothstep(0.0, 1.0, thin);
    cover = max(cover, smoothstep(88.0, 90.0, reach));
    if (cover <= 0.0) discard;
    vec3 ice = iceSurface(iceDetail, uv);
    float facing = max(dot(normalize(vWorldNormal), normalize(cameraPosition - vWorld)), 0.0);
    vec3 color = ice * (0.6 + 0.45 * facing);

    // Close up, the skin: each scale fades in as the camera comes down to it.
    float away = distance(cameraPosition, vWorld);
    float near = skinReady * (1.0 - smoothstep(0.6, 2.0, away));
    if (near > 0.0) {
      vec3 w = skinWeights(n);
      float bare = iceBare(iceDetail, uv);
      vec3 coarse = n * 30.0;
      vec3 middle = n * 300.0;
      vec3 fine = n * 3000.0;
      float middleIn = 1.0 - smoothstep(0.05, 0.4, away);
      float fineIn = 1.0 - smoothstep(0.004, 0.04, away);
      // Shading of the snow or the bare ice, about mid-grey, each scale over the last.
      vec4 a = skinSides(skinDetail, coarse, w);
      vec4 b = skinSides(skinDetail, middle, w);
      vec4 c = skinSides(skinDetail, fine, w);
      float shade = mix(a.r, a.g, bare) - 0.5;
      shade += middleIn * (mix(b.r, b.g, bare) - 0.5);
      shade += fineIn * (mix(c.r, c.g, bare) * 0.6 + c.b * 0.4 - 0.5);
      // Relief, from the finest scale shown, lit by a low sun from the north-west as the
      // vignettes are: a grazing light at each point, as a share of what the smooth ice gets.
      vec3 bumped = skinNormal(skinNormals, fineIn > 0.5 ? fine : middleIn > 0.5 ? middle : coarse, n, w, bare);
      vec3 sun = skinSun(n);
      // Slopes toward the sun brighter, away from it bluer, about a grey-blue as in the vignettes.
      float relief = clamp((dot(bumped, sun) - dot(n, sun)) * 5.0, -1.0, 1.0);
      vec3 skin = ice * vec3(0.9, 0.95, 1.0) * (0.62 + 0.7 * shade + 0.4 * max(relief, 0.0));
      skin = mix(skin, skin * vec3(0.55, 0.68, 0.88), clamp(-relief, 0.0, 1.0));
      color = mix(color, skin, near);
    }
    gl_FragColor = vec4(color, cover);
    #include <colorspace_fragment>
  }
`;

/** A snowball's ice as a layer, its reach written to the globe's `data-<key>` for the tests. */
export function iceLayerFor(key: string, base: string): LayerFactory<IceMoment | null> {
  return (host) => {
    const uniforms = {
      reach: { value: 0 },
      iceDust: { value: 0 },
      iceDetail: { value: iceDetailTexture() },
      skinDetail: { value: null as Texture | null },
      skinNormals: { value: null as Texture | null },
      skinReady: { value: 0 },
    };
    const material = new ShaderMaterial({
      uniforms,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
    });
    const geometry = new SphereGeometry(SKIN_RADIUS, 256, 128);
    const shell = new Mesh(geometry, material);
    shell.name = 'snowball-ice';
    shell.visible = false;
    host.onEarth.add(shell);

    return {
      update(moment) {
        const reach = moment?.reach ?? 0;
        host.container.dataset[key] = moment === null ? 'off' : String(Math.round(reach));
        shell.visible = reach >= 0.5;
        // The skin is fetched the first time there is ice to draw.
        if (shell.visible && uniforms.skinDetail.value === null) {
          [uniforms.skinDetail.value, uniforms.skinNormals.value] = loadSkin(
            [`${base}textures/${ICE_SKIN_FILES[0]}`, `${base}textures/${ICE_SKIN_FILES[1]}`],
            () => {
              uniforms.skinReady.value = 1;
              host.requestRender();
            },
          );
        }
        uniforms.reach.value = reach;
        uniforms.iceDust.value = moment?.dust ?? 0;
        host.requestRender();
      },
      dispose() {
        geometry.dispose();
        material.dispose();
        uniforms.skinDetail.value?.dispose();
        uniforms.skinNormals.value?.dispose();
        shell.removeFromParent();
      },
    };
  };
}

/** A glaciation's ice on its clock. */
export const iceLayer = iceLayerFor('snowballIce', import.meta.env.BASE_URL);
