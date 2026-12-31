import {
  AdditiveBlending,
  Group,
  Mesh,
  Points,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';
import { glow, stellarGas } from './evolutionShader';
import { blackHole } from './remnant';
import type { Life } from './lives';
import { turbulence } from './sky';

function rise(a: number, b: number, t: number) {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

/** Illustration units. Enlarge the compact remnants so they remain visible.
 * The visible surface fades as the envelope disperses or falls in.
 * Evaluate from the slider directly so rewind visits exactly the same state. */
export function stellarPhase(
  path: Life,
  t: number,
): { radius: number; giant: number; loss: number; flash: number; hole: number } {
  const massive = path !== 'sun';
  const giant = rise(1.65, 2.22, t);
  // The fading photosphere hides the prompt collapse. There is no
  // luminous compact star waiting for ejecta to return in this example.
  if (path === 'direct') {
    const loss = rise(2.85, 3.24, t);
    const size = 0.32 * (rise(0.28, 0.97, t) + giant);
    return { radius: size * (1 - loss), giant, loss, flash: 0, hole: rise(3.06, 3.22, t) };
  }
  const loss = massive ? rise(2.8, 3.02, t) : rise(2.48, 3.12, t);
  const hole = path === 'fallback' ? rise(3.58, 3.88, t) : 0;
  const peak = path === 'fallback' ? 0.25 : 1;
  const flash = massive ? peak * rise(2.91, 3, t) * (1 - rise(3, 3.33, t)) : 0;
  const size = rise(0.28, 0.97, t) * (massive ? 0.32 : 0.21) + giant * (massive ? 0.32 : 0.31);
  const pulse = massive ? 0 : 0.023 * giant * Math.sin(29 * t);
  const radius = (size + pulse) * (1 - loss) + (massive ? 0.021 : 0.046) * loss;
  return { radius: radius * (1 - hole), giant, loss, flash, hole };
}

// Sample the surface in the star's own frame. Granulation, colour and
// rotation are visual cues, without a temperature or rotation calibration.
const surface = `
  varying vec3 local;
  varying float facing;
  void main(){
    local=position;
    vec4 eye=modelViewMatrix*vec4(position,1.);
    facing=max(0.,dot(normalize(normalMatrix*normal),normalize(-eye.xyz)));
    gl_Position=projectionMatrix*eye;
  }
`;
const emission = `
  uniform highp sampler3D noiseMap;
  uniform vec3 tint;
  uniform float age,flash,loss;
  uniform bool direct;
  varying vec3 local;
  varying float facing;
  void main(){
    vec3 p=local*.13+vec3(0.,age*.06,0.);
    float cells=texture(noiseMap,p).r+.5*texture(noiseMap,3.*p).r+.26*texture(noiseMap,8.*p).r;
    float strength=(.49+.51*sqrt(facing))*(.55+.63*cells);
    vec3 colour=tint*strength;
    if(direct) colour*=1.-loss;
    else colour+=vec3(.18*loss+flash);
    gl_FragColor=vec4(colour,1.);
  }
`;

function starUniforms(pixels: { value: number }) {
  return {
    pixels,
    t: { value: 0 },
    age: { value: 0 },
    tint: { value: new Vector3() },
    noiseMap: { value: turbulence() },
    massive: { value: false },
    fallback: { value: false },
    direct: { value: false },
    hole: { value: 0 },
    radius: { value: 0 },
    loss: { value: 0 },
    flash: { value: 0 },
  };
}

export function lifetime(
  samples: BufferGeometry,
  pixels: { value: number },
): {
  group: Group;
  seek: (path: Life, t: number) => void;
  dispose: () => void;
} {
  const group = new Group();
  const uniforms = starUniforms(pixels);
  const tint = uniforms.tint.value;
  let remnant: ReturnType<typeof blackHole> | undefined;
  const star = new Mesh(
    new SphereGeometry(1, 64, 40),
    new ShaderMaterial({ uniforms, vertexShader: surface, fragmentShader: emission }),
  );
  const gas = new Points(
    samples,
    new ShaderMaterial({
      uniforms,
      vertexShader: stellarGas,
      fragmentShader: glow,
      transparent: true,
      premultipliedAlpha: true,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  gas.frustumCulled = false;
  group.add(star, gas);
  const red = new Vector3(1.24, 0.42, 0.08);
  const hot = new Vector3(0.74, 0.9, 1.25);
  return {
    group,
    seek(path, t) {
      const massive = path !== 'sun';
      const { radius, giant, loss, flash, hole } = stellarPhase(path, t);
      uniforms.fallback.value = path === 'fallback';
      uniforms.direct.value = path === 'direct';
      uniforms.hole.value = hole;
      if (hole > 0 && !remnant) {
        remnant = blackHole(uniforms);
        group.add(remnant.mesh);
      }
      if (remnant) {
        remnant.mesh.visible = hole > 0;
        remnant.horizon.value = 0.057 * hole;
      }
      uniforms.t.value = Math.min(4, t * 4);
      uniforms.age.value = t;
      uniforms.massive.value = massive;
      uniforms.radius.value = radius;
      uniforms.loss.value = loss;
      uniforms.flash.value = flash;
      if (massive) tint.set(0.55, 0.79, 1.35);
      else tint.set(1.14, 0.83, 0.47);
      tint.lerp(red, giant);
      if (path !== 'direct') tint.lerp(hot, loss);
      star.visible = radius > 0;
      star.scale.setScalar(radius);
      star.rotation.y = t * 1.8;
    },
    dispose() {
      star.geometry.dispose();
      star.material.dispose();
      gas.geometry.dispose();
      gas.material.dispose();
      remnant?.dispose();
      uniforms.noiseMap.value.dispose();
    },
  };
}
