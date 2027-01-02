/** Streaks of light on the paths in wind.ts. Lay these out once. A pulse on a path
 * follows the parcel's modelled flight time as the shared clock advances. */
import {
  AdditiveBlending,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  ShaderMaterial,
  Vector3,
} from 'three';
import { direction, pathOf, type Wind } from './wind';

const VERTEX = /* glsl */ `
  attribute vec3 direction_;
  attribute vec4 trail;
  uniform float phase;
  uniform bool focus;
  uniform vec3 observer;
  varying vec4 parcel;
  varying vec3 point;
  void main() {
    vec3 across = normalize(cross(direction_,observer-position));
    // Let the blue haze spread with distance, keeping the optional focused paths narrow.
    float spread = min(0.85, length(position-vec3(1,0,0)));
    float width_ = trail.w < 0.0 ? 0.014 : spread * (0.014 + 0.036 * fract(trail.w * 43.1));
    point = position + across * (trail.z * width_);
    parcel = vec4(trail.x-phase,trail.y,trail.z,trail.w);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(point,1.0);
    if(trail.w < 0.0 && !focus) gl_Position = vec4(2.0,2.0,2.0,1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec4 parcel;
  varying vec3 point;
  uniform float size;
  uniform float radius;
  uniform float rim;
  uniform vec3 observer;
  void main() {
    // Hide the far side of the wind behind the star and disc.
    vec3 ray = normalize(point-observer);
    vec3 to = vec3(1,0,0)-point;
    if(dot(to,ray)<0.0 && length(cross(to,ray))<radius) discard;
    if(point.z*observer.z<0.0 && length(point.xy-ray.xy*point.z/ray.z)<rim) discard;
    float seed = abs(parcel.w);
    float tick = fract(parcel.x*(1.4 + 2.1*seed)+seed*54.0)-0.5;
    float clump = exp(-tick*tick*96.0);
    float haze = exp(-parcel.z*parcel.z*5.0);
    float core = haze*haze*haze*haze;
    float bright = parcel.y*(0.09+clump)*(0.7*haze+0.65*core)*(0.22+0.56*seed);
    // Keep the face of the supergiant visible through the foreground gas.
    bright *= mix(0.14,1.0,smoothstep(0.78,1.04,length(cross(to,ray))/radius));
    vec3 tone = parcel.w < 0.0 ? vec3(2.4,1.05,0.28) : vec3(0.24,0.53,1.0);
    gl_FragColor=vec4(tone,bright * smoothstep(0.16,0.5,1.0/size) * 0.58);
  }
`;

/** Soft strips centred on each path, fading at both ends. */
function strips(wind: Wind) {
  // Each pair stores the time, brightness, side and a signed seed (negative for focused gas).
  const vertices: number[] = [],
    tangents: number[] = [],
    trails: number[] = [],
    indices: number[] = [];
  for (const focused of [false, true]) {
    const count = focused ? 105 : 740;
    for (let i = 0; i < count; i++) {
      const path = pathOf(wind, direction(i, count, focused));
      // Use a different sequence from the launch angles so brightness has no preferred side.
      const seed = (focused ? -1 : 1) * (((i + 1) * Math.SQRT2) % 1);
      const end = path.at(-1);
      if (!end) continue;
      const reachesDisc = Math.hypot(...end.at) <= wind.rim;
      path.forEach(({ at, time }, k) => {
        const prev = path[k - 1]?.at ?? at;
        const next = path[k + 1]?.at ?? at;
        const base = vertices.length / 3;
        // Fade the expanding wind with distance. Keep paths reaching the model disc
        // legible through the turn. Brightness is illustrative.
        const r = Math.hypot(at[0] - 1, at[1], at[2]);
        const fade =
          Math.min(1, time * 5, (end.time - time) * 10) *
          (reachesDisc ? 1 : (wind.radius / r) ** 2);
        for (const side of [-1, 1]) {
          vertices.push(...at);
          tangents.push(next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]);
          trails.push(time, fade, side, seed);
        }
        if (k > 0) indices.push(base - 2, base - 1, base, base, base - 1, base + 1);
      });
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('direction_', new Float32BufferAttribute(tangents, 3));
  geometry.setAttribute('trail', new Float32BufferAttribute(trails, 4));
  geometry.setIndex(indices);
  return geometry;
}

export function windLight(wind: Wind): {
  mesh: Mesh;
  draw: (star: Vector3, eye: Vector3, phase: number, focus: boolean) => void;
  dispose: () => void;
} {
  const uniforms = {
    size: { value: 1 },
    phase: { value: 0 },
    radius: { value: wind.radius },
    rim: { value: wind.rim },
    focus: { value: false },
    observer: { value: new Vector3() },
  };
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms,
    transparent: true,
    blending: AdditiveBlending,
    side: DoubleSide,
    forceSinglePass: true,
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new Mesh(strips(wind), material);
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  const up = new Vector3(0, 1, 0);
  return {
    mesh,
    draw(star: Vector3, eye: Vector3, phase: number, focus: boolean) {
      const size = star.length();
      mesh.visible = size < 6.25;
      if (!mesh.visible) return;
      const out = star.clone().normalize();
      const along = up.clone().cross(out);
      mesh.matrix.makeBasis(out, along, up).scale(new Vector3(size, size, size));
      mesh.matrixWorldNeedsUpdate = true;
      uniforms.size.value = size;
      uniforms.phase.value = phase;
      uniforms.focus.value = focus;
      uniforms.observer.value.set(out.dot(eye), along.dot(eye), up.dot(eye)).divideScalar(size);
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}
