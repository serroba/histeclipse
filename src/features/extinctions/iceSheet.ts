/**
 * The end-Ordovician's ice sheet over Gondwana (#1202, #1582): far away the white it has always
 * been, whole over its middle and fading out to its rim; close up, as the snowball's ice is
 * (#1573), photographed snow and ice (the same CC0 sets, `histeclipse-pipeline ice-skin`) seen from
 * three sides at three scales that fade in as the camera comes down. Land ice, not a snowball's sea
 * glacier: snow over the sheet, bare ice only toward its margins, where it melts faster than snow
 * falls (its ablation zone), in patches. Drawn on a shell just above the ground, its own material,
 * so it has samplers the Earth shader lacks. An illustration.
 */

import { Mesh, ShaderMaterial, SphereGeometry, Vector3, type IUniform, type Texture } from 'three';

import { ICE_SKIN_FILES, loadSkin, SKIN_GLSL, SKIN_NOISE, SKIN_RADIUS } from '../../globe/skin';

/** The sheet's colour from afar, linear: the white the cap was drawn in (#1202). */
const ICE = [0.94, 0.97, 1] as const;
/** How opaque it is from afar, as the cap was. */
const OPACITY = 0.85;
/** Where its fade to the rim begins, as a share of its reach. */
const WHOLE = 0.55;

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
  uniform vec3 iceCentre;
  uniform float iceReach;
  uniform sampler2D skinDetail;
  uniform sampler2D skinNormals;
  uniform float skinReady;
  varying vec3 vLocal;
  varying vec3 vWorld;
  ${SKIN_GLSL}
  ${SKIN_NOISE}

  void main() {
    #include <logdepthbuf_fragment>
    vec3 n = normalize(vLocal);
    // How far out from its centre, as a share of its reach: whole to ${WHOLE.toFixed(2)}, fading to the rim.
    float out_ = acos(clamp(dot(n, iceCentre), -1.0, 1.0)) / max(iceReach, 1e-4);
    if (out_ >= 1.0) discard;
    float cover = clamp((1.0 - out_) / ${(1 - WHOLE).toFixed(2)}, 0.0, 1.0);
    vec3 ice = vec3(${ICE.map((c) => c.toFixed(2)).join(', ')});
    vec3 color = ice;
    float opacity = ${OPACITY.toFixed(2)};

    // Close up, the skin: each scale fades in as the camera comes down to it.
    float away = distance(cameraPosition, vWorld);
    float near = skinReady * (1.0 - smoothstep(0.3, 0.9, away));
    if (near > 0.0) {
      vec3 w = skinWeights(n);
      vec3 coarse = n * 30.0;
      vec3 middle = n * 300.0;
      vec3 fine = n * 3000.0;
      float middleIn = 1.0 - smoothstep(0.05, 0.4, away);
      float fineIn = 1.0 - smoothstep(0.004, 0.04, away);
      vec4 a = skinSides(skinDetail, coarse, w);
      vec4 b = skinSides(skinDetail, middle, w);
      vec4 c = skinSides(skinDetail, fine, w);
      // Bare ice toward the margins, in patches; snow over the rest.
      float bare = smoothstep(0.62, 0.9, out_ + 1.5 * (b.g - 0.5) + 0.8 * (a.r - 0.5));
      // The coarse scale only faintly, so its tiles never read as a grid.
      float shade = 0.4 * (mix(a.r, a.g, bare) - 0.5);
      shade += middleIn * (mix(b.r, b.g, bare) - 0.5);
      shade += fineIn * (mix(c.r, c.g, bare) * 0.6 + c.b * 0.4 - 0.5);
      vec3 bumped = skinNormal(skinNormals, fineIn > 0.5 ? fine : middle, n, w, bare);
      vec3 sun = skinSun(n);
      float relief = middleIn * clamp((dot(bumped, sun) - dot(n, sun)) * 5.0, -1.0, 1.0);
      // About as bright as the white from afar; slopes from the sun bluer, bare ice greyer-blue.
      vec3 tint = mix(vec3(0.97, 0.98, 1.0), vec3(0.66, 0.77, 0.88), bare);
      vec3 skin = ice * tint * (0.9 + 0.7 * shade + 0.25 * max(relief, 0.0));
      skin = mix(skin, skin * vec3(0.55, 0.68, 0.88), clamp(-relief, 0.0, 1.0));
      color = mix(color, skin, near);
      // Close up the rim thins into patches over a wide band, never a line, so as the sheet
      // grows or melts the patches thicken and merge, or thin out (#1582).
      vec3 lobed = n * 12.0;
      float patchy = smoothstep(0.25, 0.85, cover + 0.6 * lobes(lobed, length(fwidth(lobed))));
      cover = mix(cover * opacity, patchy, near);
      opacity = 1.0;
    }
    gl_FragColor = vec4(color, cover * opacity);
    #include <colorspace_fragment>
  }
`;

/** The sheet's shell and what it is drawn with: where, how far, and the skin. */
export interface IceSheet {
  readonly mesh: Mesh<SphereGeometry, ShaderMaterial>;
  /** Centre it on `centre` (a unit vector on the Earth) reaching `degrees` from it. */
  place(centre: Vector3, degrees: number): void;
  dispose(): void;
}

/** An ice sheet's shell, hidden until placed; its skin fetched the first time it shows. */
export function iceSheet(base: string, requestRender: () => void): IceSheet {
  const uniforms = {
    iceCentre: { value: new Vector3(0, -1, 0) },
    iceReach: { value: 0 },
    skinDetail: { value: null } as IUniform<Texture | null>,
    skinNormals: { value: null } as IUniform<Texture | null>,
    skinReady: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new Mesh(new SphereGeometry(SKIN_RADIUS, 256, 128), material);
  mesh.name = 'ice-sheet';
  mesh.visible = false;
  return {
    mesh,
    place(centre, degrees) {
      uniforms.iceCentre.value.copy(centre).normalize();
      uniforms.iceReach.value = (Math.max(0, degrees) * Math.PI) / 180;
      mesh.visible = degrees > 0;
      if (mesh.visible && uniforms.skinDetail.value === null) {
        [uniforms.skinDetail.value, uniforms.skinNormals.value] = loadSkin(
          [`${base}textures/${ICE_SKIN_FILES[0]}`, `${base}textures/${ICE_SKIN_FILES[1]}`],
          () => {
            uniforms.skinReady.value = 1;
            requestRender();
          },
        );
      }
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
      uniforms.skinDetail.value?.dispose();
      uniforms.skinNormals.value?.dispose();
      mesh.removeFromParent();
    },
  };
}
