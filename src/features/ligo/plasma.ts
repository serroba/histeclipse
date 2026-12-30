/**
 * Inside the expanding, ionised ejecta. Flow and colours are illustrative.
 * Sample a continuous field around the camera so turning around the nuclei
 * also turns through the gas. All motion follows the merger slider.
 */
import {
  BackSide,
  Data3DTexture,
  LinearFilter,
  MathUtils,
  Mesh,
  RedFormat,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
} from 'three';
import { seeded } from '../../story/seeded';

function turbulence() {
  const random = seeded(170817);
  const side = 48;
  const bytes = new Uint8Array(side ** 3);
  for (let i = 0; i < bytes.length; i++) bytes[i] = random() * 256;
  const field = new Data3DTexture(bytes, side, side, side);
  field.format = RedFormat;
  field.wrapS = field.wrapT = field.wrapR = RepeatWrapping;
  field.magFilter = field.minFilter = LinearFilter;
  field.needsUpdate = true;
  return field;
}

const fragmentShader = `
  uniform highp sampler3D field;
  uniform float seconds, immersion, focus;
  varying vec3 ray;
  varying vec3 eye;

  float noise3(vec3 p) {
    return texture(field,p / 48.).r - .5;
  }

  // Fold a moving stream into broad billows and thinner hot fronts.
  float current(vec3 p) {
    float t = seconds * .07;
    vec3 bend = vec3(noise3(p.yzx), noise3(p.zxy - vec3(t,0.,0.)),
                     noise3(p.xyz + vec3(0.,t,0.)));
    p += 1.4 * bend;
    p.y *= 1.65;
    float f = noise3(p);
    p = p.zxy * 2.13 + vec3(t,.0,-t);
    f += .52 * noise3(p);
    p = p.yzx * 2.07 + vec3(-t,t,0.);
    f += .27 * noise3(p);
    f += .135 * noise3(p * 2.15);
    f += .07 * noise3(p * 4.31);
    return f;
  }

  void main() {
    vec3 dir = normalize(ray);
    // Magnify around the incoming filament without sweeping through
    // unrelated layers of the field as we approach it.
    vec3 p = dir * 6. + (dir - vec3(0.,0.,1.)) * 5. * (1. - immersion);
    p.xy = mat2(.93,.37,-.37,.93) * p.xy;
    p += vec3(focus * 1.06 - seconds * .125, seconds * .061, seconds * .049);
    float billow = current(p);
    float heat = smoothstep(-.44,.52,billow + .45 * noise3(p * .62));
    float front = 1. - smoothstep(0.,.26,abs(billow-.22));
    float filament = 1. - smoothstep(.0,.042,abs(billow-.22));
    vec3 light = mix(vec3(.082,.028,.105),vec3(.59,.133,.079),heat);
    light += vec3(.31,.17,.04) * front * front + vec3(.22,.17,.055) * filament;
    // Keep the centre dark enough to read the capture flashes.
    vec3 viewDir = normalize(eye);
    float radius = length(viewDir.xy);
    float edge = smoothstep(.015,.29,radius);
    float spread = smoothstep(.0,.48,immersion - .85 * radius);
    float shade = 1. - .69 * smoothstep(.16,.4,-viewDir.y);
    gl_FragColor = vec4(light * (.58+.42*edge) * shade * spread * immersion,1.);
  }
`;

export function createPlasma(): {
  mesh: Mesh;
  set(ms: number, zoom: number, focus: number): void;
  dispose(): void;
} {
  const field = turbulence();
  const seconds = { value: 0 };
  const immersion = { value: 0 };
  const focus = { value: 0 };
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: { field: { value: field }, seconds, immersion, focus },
    vertexShader: `
      varying vec3 ray;
      varying vec3 eye;
      void main() {
        ray = position;
        eye = normalize(mat3(modelViewMatrix) * position) * 50.;
        gl_Position = projectionMatrix * vec4(eye,1.);
      }`,
    fragmentShader,
  });
  const mesh = new Mesh(new SphereGeometry(1, 32, 16), material);
  mesh.name = 'ejecta plasma';
  mesh.frustumCulled = false;
  return {
    mesh,
    set(ms, zoom, position) {
      seconds.value = ms / 1000;
      focus.value = position;
      immersion.value = MathUtils.smoothstep(zoom, 0.31, 0.94);
      mesh.visible = immersion.value > 0;
    },
    dispose() {
      field.dispose();
      material.dispose();
      mesh.geometry.dispose();
    },
  };
}
