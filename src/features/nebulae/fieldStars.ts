import { BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector4 } from 'three';
import type { Nebula } from './catalogue';
import sources from './sources.json';

type Field = Nebula['id'];
// UV at the origin and per model unit, as seen from the reference camera.
export const frames = {
  hh47: new Vector4(0.5, 0.5, 0.42, (0.42 * 1798) / 670),
  sn1987a: new Vector4(0.495, 0.492, 0.355, (0.355 * 1077) / 1050),
  carina: new Vector4(0.466, 0.427, 0.148, 0.238),
  lagoon: new Vector4(0.429527, 0.575524, 0.46, 0.39),
  pillars: new Vector4(0.5, 0.5, 0.716, 0.414),
};

export function position(id: Field, u: number, v: number, z: number): [number, number, number] {
  const f = frames[id];
  const perspective = 1 - z / 3.12;
  return [((u - f.x) * perspective) / f.z, ((v - f.y) * perspective) / f.w, z];
}

// The pipeline's nebula-stars command places the named reference first.
function read(id: keyof typeof sources) {
  const bytes = Uint8Array.from(atob(sources[id]), (c) => c.charCodeAt(0));
  return new DataView(bytes.buffer);
}

export function anchor(id: 'carina' | 'lagoon'): [number, number, number] {
  const data = read(id);
  return position(
    id,
    data.getUint16(0) / 65535,
    data.getUint16(2) / 65535,
    id === 'carina' ? 0 : 0.12,
  );
}

function sourceAt(id: keyof typeof sources, data: DataView, i: number) {
  if (i === 0 && id !== 'pillars') return anchor(id);
  const u = data.getUint16(i) / 65535,
    v = data.getUint16(i + 2) / 65535;
  // Depth is illustrative. Cancel the displacement in the reference view.
  const z = 1.1 * Math.sin(803 * u + 593 * v) * Math.cos(467 * u - 311 * v);
  return position(id, u, v, z);
}

// The second record is the additional named point in each field.
export function reference(id: 'carina' | 'lagoon'): [number, number, number] {
  return sourceAt(id, read(id), 5);
}

export function fieldStars(
  id: keyof typeof sources,
  cut: { value: boolean },
  pixels: { value: number },
): Points<BufferGeometry, ShaderMaterial> {
  const data = read(id);
  const xyz: number[] = [],
    magnitude: number[] = [];
  for (let i = 0; i < data.byteLength; i += 5) {
    xyz.push(...sourceAt(id, data, i));
    magnitude.push(data.getUint8(i + 4) / 10);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(xyz), 3));
  geometry.setAttribute('magnitude', new BufferAttribute(new Float32Array(magnitude), 1));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { cut, pixels },
    vertexShader: `
    uniform bool cut;
    uniform float pixels;
    attribute float magnitude;
    varying float light;
    void main(){
      vec4 eye=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*eye;
      float power=1.-smoothstep(6.,16.,magnitude);
      gl_PointSize=clamp((.008+.018*power)*pixels/max(.2,-eye.z),3.,24.);
      light=(.24+.74*power)*smoothstep(.05,.6,-eye.z);
      if(cut && position.z>0.) light=0.;
    }`,
    fragmentShader: `
    varying float light;
    void main(){
      vec2 q=gl_PointCoord-.5;
      float r=dot(q,q);
      gl_FragColor=vec4(.86,.91,1.,light*(.84*exp(-100.*r)+.16*exp(-21.*r)));
    }`,
  });
  const stars = new Points(geometry, material);
  stars.renderOrder = 1;
  return stars;
}
