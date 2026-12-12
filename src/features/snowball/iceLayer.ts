/**
 * A snowball's ice on the globe as its clock plays (#1548): ice from each pole, softly edged,
 * reaching toward the equator as far as the moment says, out to the edge of the snowball the
 * reader has chosen (frozen over, a thin open band, or open tropics). It is drawn as deep time's
 * sketch draws it, as the vignettes paint it (#1567): ridged and sunlit, blue in the troughs,
 * dusty in the tropics late in the freeze. An illustration. A layer on the globe's host:
 * `globe.addLayer(iceLayer)`.
 */

import { Mesh, ShaderMaterial, SphereGeometry } from 'three';

import type { LayerFactory } from '../../globe/layerHost';
import { ICE_SURFACE, iceDetailTexture } from '../../globe/iceShader';

/** The ice at a moment: how far each cap reaches from its pole, degrees; and its dust, 0–1. */
export interface IceMoment {
  readonly reach: number;
  readonly dust: number;
}

/** The degrees from its pole a snowball's ice reaches, its edge at `edge` latitude (<0: none). */
export function capDegrees(edge: number, share: number): number {
  return (90 - Math.max(0, edge)) * Math.min(1, Math.max(0, share));
}

/** How far the rim fades, degrees of latitude. */
const RIM = 3;

const VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 vLocal;
  varying vec3 vWorldNormal;
  void main() {
    vLocal = position;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

const FRAGMENT = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform float reach;
  uniform sampler2D iceDetail;
  varying vec3 vLocal;
  varying vec3 vWorldNormal;
  vec3 srgb(vec3 c) { return pow(c, vec3(2.2)); }
  ${ICE_SURFACE}
  void main() {
    #include <logdepthbuf_fragment>
    vec3 n = normalize(vLocal);
    float latitude = degrees(asin(clamp(n.y, -1.0, 1.0)));
    float longitude = atan(-n.z, n.x);
    vec2 uv = vec2(longitude / 6.283185307179586 + 0.5, latitude / 180.0 + 0.5);
    // Covered poleward of the edge, fading over the rim; frozen over, everywhere.
    float edge = 90.0 - reach;
    float cover = reach >= 89.9 ? 1.0 : smoothstep(edge, edge + ${RIM.toFixed(1)}, abs(latitude));
    if (cover <= 0.0) discard;
    // Lit as deep time lights the globe: softly, from the viewer.
    float facing = max(dot(normalize(vWorldNormal), normalize(cameraPosition)), 0.0);
    gl_FragColor = vec4(iceSurface(iceDetail, uv) * (0.6 + 0.45 * facing), cover);
    #include <colorspace_fragment>
  }
`;

export const iceLayer: LayerFactory<IceMoment | null> = (host) => {
  const uniforms = {
    reach: { value: 0 },
    iceDust: { value: 0 },
    iceDetail: { value: iceDetailTexture() },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
  });
  const geometry = new SphereGeometry(1.004, 128, 64);
  const shell = new Mesh(geometry, material);
  shell.name = 'snowball-ice';
  shell.visible = false;
  host.onEarth.add(shell);

  return {
    update(moment) {
      const reach = moment?.reach ?? 0;
      host.container.dataset['snowballIce'] = moment === null ? 'off' : String(Math.round(reach));
      shell.visible = reach >= 0.5;
      uniforms.reach.value = reach;
      uniforms.iceDust.value = moment?.dust ?? 0;
      host.requestRender();
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      shell.removeFromParent();
    },
  };
};
