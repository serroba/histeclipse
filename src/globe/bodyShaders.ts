/**
 * The shaders of the Moon (lit by the Sun, and in eclipse) and of Earth's atmosphere (#379). The
 * Sun's and the corona's are in sunShaders.ts.
 */

import { OCCULTATION } from './solarShaders';

export const MOON_VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec2 vUv;
  varying vec3 vWorldPosition;
  varying vec3 vWorldNormal;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorldPosition = world.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
    #include <logdepthbuf_vertex>
  }
`;

// The Moon lit by the Sun, darkened by Earth's shadow where Earth covers part or all of the
// Sun (Earth at the scene's origin). In the umbra, sunlight bent through Earth's atmosphere
// still reaches the Moon and turns it copper; its brightness here is chosen to be visible.
export const MOON_FRAGMENT = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  ${OCCULTATION}
  uniform sampler2D map;
  uniform vec3 sunPosition;
  uniform float sunRadius;
  uniform float earthRadius;
  varying vec2 vUv;
  varying vec3 vWorldPosition;
  varying vec3 vWorldNormal;

  void main() {
    #include <logdepthbuf_fragment>
    vec3 albedo = texture2D(map, vUv).rgb;
    float facing = max(dot(normalize(vWorldNormal), normalize(sunPosition - vWorldPosition)), 0.0);
    float sunlight = sunlightAt(vWorldPosition, sunPosition, sunRadius, vec3(0.0), earthRadius);
    vec3 copper = vec3(0.55, 0.16, 0.06) * 0.22 * pow(1.0 - sunlight, 3.0);
    gl_FragColor = vec4(albedo * facing * (sunlight + copper), 1.0);
    #include <colorspace_fragment>
  }
`;

export const ATMOSPHERE_VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 vViewNormal;
  varying vec3 vViewRay;
  varying vec3 vWorldNormal;
  void main() {
    vViewNormal = normalize(normalMatrix * normal);
    vViewRay = (modelViewMatrix * vec4(position, 1.0)).xyz;
    vWorldNormal = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

/**
 * Earth's atmosphere as a glow round its limb; and, seen from far off in Earth's shadow, as from
 * the Moon in a lunar eclipse (#1466), the ring of every sunrise and sunset at once: sunlight
 * bent through the lower air and reddened, hugging the limb, brightest toward the Sun, as
 * Surveyor 3 photographed it from the Moon in 1967 and Kaguya filmed it from orbit in 2009. Its
 * brightness is a middling eclipse's; each eclipse's own (its Danjon value, darker after great
 * eruptions) is not drawn.
 */
export const ATMOSPHERE_FRAGMENT = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  ${OCCULTATION}
  uniform vec3 sunDirection;
  uniform float evenLight;
  uniform vec4 earthFold;
  varying vec3 vViewNormal;
  varying vec3 vViewRay;
  varying vec3 vWorldNormal;
  void main() {
    #include <logdepthbuf_fragment>
    // A band thinning smoothly outward (#1098), tight enough to stay a thin rim seen up
    // close, where the camera sits almost inside the shell.
    float rim = pow(clamp(0.93 + dot(vViewNormal, vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 3.0);
    // In deep time we can tilt right down to the horizon. Relative to the
    // actual ray, the 1.04-radius shell has cosine 0 on its outer edge and
    // sqrt(1 - 1/1.04²) at the ground. Fade to space across that thickness.
    float grazing = dot(normalize(vViewNormal), normalize(vViewRay));
    rim = mix(rim, 1.75 * pow(clamp(grazing / 0.275, 0.0, 1.0), 4.0), evenLight);
    float sunlit = smoothstep(-0.35, 0.35, dot(normalize(vWorldNormal), sunDirection));
    sunlit = mix(sunlit, 0.75, evenLight);
    // The day limb a pale blue-white, the night a whisper of blue: no hard band, and no
    // amber at the terminator — the shell is thick enough that the dusk arc grazes its limb
    // the whole way round up close, and the warmth smeared (#1098).
    vec3 color = mix(vec3(0.25, 0.45, 0.95), vec3(0.6, 0.75, 1.0), sunlit);
    // The red ring: how much of the Sun Earth hides from the camera, only from far off (the
    // Moon is 60 Earth radii away; a camera close over the night side sees no ring).
    float hidden = 1.0 - sunlightAt(cameraPosition, sunDirection * 23455.0, 109.1, vec3(0.0), 1.0);
    float far = smoothstep(15.0, 30.0, length(cameraPosition));
    // Hugging the limb: the shell's inner edge, where it meets Earth's disc.
    float limb = smoothstep(-0.14, -0.27, dot(vViewNormal, vec3(0.0, 0.0, 1.0)));
    float sunward = 0.55 + 0.45 * smoothstep(-0.02, 0.02, dot(normalize(vWorldNormal), sunDirection));
    vec3 ring = vec3(1.0, 0.36, 0.12) * 1.6 * hidden * far * limb * sunward;
    float opacity = mix(1.0, smoothstep(0.0, 0.24, grazing), evenLight);
    gl_FragColor = vec4(color * rim * (0.04 + 0.4 * sunlit) * (1.0 - hidden * far) + ring, opacity * (1.0 - smoothstep(0.0, 0.30, earthFold.x)));
  }
`;
