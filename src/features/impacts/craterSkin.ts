/**
 * Chicxulub close up (#1583), as the snowball ice and the flood lavas are (#1573, #1577):
 * photographed rock and ground, CC0 sets from Poly Haven (`histeclipse-pipeline crater-skin`),
 * drawn on a shell over the ground where the Earth shader's part (`strikeGroundPart.ts`) draws the
 * crater and its blanket, fading in as the camera comes down. The cavity's bowl in shadow while it
 * is open; the central uplift, the ring of peaks and the rim in broken rock (breccia) as they
 * form; the floor inside the ring, and patches of the trough beyond it, sealed by the impact-melt
 * sheet once the crater has settled (Gulick et al. 2019; Morgan et al. 2016); and the ejecta
 * blanket, thinning as the cube of distance, its edge thinning into patches as it spreads. Far
 * away the part's own drawing shows through, unchanged. An illustration: the textures and the
 * melt's patches are drawn, not mapped.
 *
 * The shell reads the part's uniforms, the same objects the part's layer sets.
 */

import { Mesh, ShaderMaterial, SphereGeometry, type IUniform, type Texture } from 'three';

import type { LayerFactory } from '../../globe/layerHost';
import { loadSkin, SKIN_GLSL, SKIN_NOISE, SKIN_RADIUS } from '../../globe/skin';
import { STRIKE_GROUND_PART } from './strikeGroundPart';

/** Drawn after the ground's see-through tiles (0), before the strike's sky. */
export const CRATER_SKIN_ORDER = 1;
/** The skin's textures, as the pipeline writes them. */
export const CRATER_SKIN_FILES = ['crater-skin-detail.webp', 'crater-skin-normals.webp'] as const;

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

const FRAGMENT = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform float strikeActive;
  uniform vec3 strikeCenter;
  uniform vec4 strikeCrater;
  uniform vec4 strikeSpread;
  uniform sampler2D craterDetail;
  uniform sampler2D craterNormals;
  uniform float skinReady;
  varying vec3 vLocal;
  varying vec3 vWorld;
  ${SKIN_GLSL}
  ${SKIN_NOISE}

  void main() {
    #include <logdepthbuf_fragment>
    float away = distance(cameraPosition, vWorld);
    float near = skinReady * strikeActive * (1.0 - smoothstep(0.3, 0.9, away));
    if (near <= 0.0) discard;
    vec3 n = normalize(vLocal);
    float angle = acos(clamp(dot(n, strikeCenter), -1.0, 1.0));
    float km = angle * 6371.0;
    vec3 lobed = n * 400.0;
    float patches = lobes(lobed, length(fwidth(lobed)));

    // The crater, as the part draws it: the hole's radius and depth, the uplift, ring and rim.
    float hole = strikeCrater.x;
    float settled = strikeSpread.x;
    float formed = clamp(strikeCrater.y + settled, 0.0, 1.0);
    float inside = hole > 0.0 ? 1.0 - smoothstep(hole - 3.0, hole + 3.0, km) : 0.0;
    float rim = hole > 0.0 ? exp(-pow((km - hole) / 8.0, 2.0)) * max(strikeCrater.y, settled) : 0.0;
    float uplift = exp(-pow(km / 18.0, 2.0)) * strikeCrater.z;
    float ring = exp(-pow((km - 45.0) / 6.0, 2.0)) * strikeCrater.w;
    float crater = max(inside, rim) * formed;
    // The melt sheet over the floor inside the ring, and in patches of the trough beyond it.
    float floor_ = 1.0 - smoothstep(36.0, 44.0, km);
    float trough = smoothstep(52.0, 60.0, km) * (1.0 - smoothstep(hole - 18.0, hole - 8.0, km));
    float melt = settled * inside * max(floor_, trough * smoothstep(-0.05, 0.1, patches));
    float breccia = clamp(max(max(rim, ring), uplift) + (1.0 - settled) * inside, 0.0, 1.0);

    // The blanket, thinning as the cube of distance from the rim, as the part's; its edge, and
    // its thinnest reaches, breaking into patches, never a line.
    float r = max(km, 100.0) / 100.0;
    float metres = 0.14 * pow(100000.0, 0.74) / (r * r * r);
    float thick = clamp((log(metres) / log(10.0) + 2.0) / 5.0, 0.0, 1.0);
    float reach = max(strikeSpread.y, 1e-4);
    float reached = smoothstep(-0.3, 0.3, (reach - angle) / (0.25 * reach) + 2.0 * patches);
    // Never more than the part lays (its 0.75 of the thickness), so close up the blanket covers
    // no more than from afar; broken into patches where it thins.
    float lumpy = clamp(1.0 + 2.5 * patches * (1.0 - thick), 0.0, 1.0);
    float blanket = 0.75 * thick * lumpy * reached * strikeSpread.z;
    float cover = max(crater, blanket * (1.0 - inside)) * near;
    if (cover <= 0.01) discard;

    vec3 w = skinWeights(n);
    vec3 coarse = n * 30.0;
    vec3 middle = n * 300.0;
    vec3 fine = n * 3000.0;
    float middleIn = 1.0 - smoothstep(0.05, 0.4, away);
    float fineIn = 1.0 - smoothstep(0.004, 0.04, away);
    vec4 a = skinSides(craterDetail, coarse, w);
    vec4 b = skinSides(craterDetail, middle, w);
    vec4 c = skinSides(craterDetail, fine, w);
    // Shading about mid-grey, each scale over the last: the ejecta's, the breccia's, the melt's.
    vec3 shades = 0.5 + 0.2 * (a.rgb - 0.5) + middleIn * (b.rgb - 0.5) + 0.6 * fineIn * (c.rgb - 0.5);
    float rough = breccia;
    vec3 bumped = skinNormal(craterNormals, fineIn > 0.5 ? fine : middle, n, w, 1.0 - rough);
    vec3 sun = skinSun(n);
    float relief = middleIn * clamp((dot(bumped, sun) - dot(n, sun)) * 4.0, -1.0, 1.0);

    // Our palette, as the part's: dust, pale broken rock, dark glassy melt.
    vec3 ejecta = vec3(0.36, 0.3, 0.24) * (1.0 + 1.1 * (shades.b - 0.5));
    vec3 rock = vec3(0.62, 0.53, 0.4) * (1.0 + 1.1 * (shades.g - 0.5)) * (1.0 + 0.6 * uplift);
    vec3 glass = vec3(0.035, 0.032, 0.03) * (1.0 + 1.6 * (shades.r - 0.5));
    vec3 color = mix(ejecta, rock, breccia);
    color = mix(color, glass, melt);
    color *= max(0.3, 1.0 + 0.45 * relief);
    // The open cavity's bowl in shadow, as the part's.
    float bowl = hole > 0.0 ? clamp(1.0 - pow(km / hole, 2.0), 0.0, 1.0) : 0.0;
    color *= mix(1.0, 0.35, bowl * strikeCrater.y * inside);
    gl_FragColor = vec4(color, cover);
    #include <colorspace_fragment>
  }
`;

/** The crater's skin: shown while a strike is watched (true), or not. */
export function craterSkinLayer(base: string): LayerFactory<boolean> {
  return (host) => {
    const craterDetail: IUniform<Texture | null> = { value: null };
    const craterNormals: IUniform<Texture | null> = { value: null };
    const skinReady: IUniform<number> = { value: 0 };
    const uniforms = {
      ...host.earthPart(STRIKE_GROUND_PART),
      craterDetail,
      craterNormals,
      skinReady,
    };
    const material = new ShaderMaterial({
      uniforms,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      // Over today's globe the ground is drawn in imagery tiles, see-through and written to the
      // depth buffer a hair above the sphere: so drawn over the ground regardless, after it
      // (renderOrder), its far side culled as any sphere's; the strike's own sky after it still
      // veils it (impactShell.ts).
      depthTest: false,
    });
    const geometry = new SphereGeometry(SKIN_RADIUS, 256, 128);
    const shell = new Mesh(geometry, material);
    shell.renderOrder = CRATER_SKIN_ORDER;
    shell.name = 'crater-skin';
    shell.visible = false;
    host.onEarth.add(shell);
    return {
      update(struck) {
        shell.visible = struck;
        host.container.dataset['craterSkin'] = String(struck);
        // The skin is fetched the first time there is a strike to draw.
        if (struck && craterDetail.value === null) {
          [craterDetail.value, craterNormals.value] = loadSkin(
            [`${base}textures/${CRATER_SKIN_FILES[0]}`, `${base}textures/${CRATER_SKIN_FILES[1]}`],
            () => {
              skinReady.value = 1;
              host.requestRender();
            },
          );
        }
        host.requestRender();
      },
      dispose() {
        geometry.dispose();
        material.dispose();
        craterDetail.value?.dispose();
        craterNormals.value?.dispose();
        shell.removeFromParent();
      },
    };
  };
}
