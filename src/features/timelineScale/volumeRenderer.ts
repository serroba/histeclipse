import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Camera,
  Matrix4,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { COUNT, FRAMES, type Frame } from './volumeTracks';

// Bytes are read in file order regardless of CPU endianness. Interpolate across the
// shorter periodic displacement. Render soft light around the dense regions and a
// sharper point for each tracer. The light is illustrative, not a measured flux.
const vertexShader = /* glsl */ `
attribute vec4 earlier;
attribute vec4 later;
uniform float fraction;
uniform float box;
uniform vec2 viewport;
uniform vec3 pivot;
uniform mat4 orbit;
varying float density;
varying float gain;
varying float diameter;
varying float star;
vec4 unpackFrame(vec4 bytes) {
  uvec4 b = uvec4(bytes);
  uint n = b.x | (b.y << 8) | (b.z << 16) | (b.w << 24);
  return vec4(float(n & 1023u),float((n >> 10) & 1023u),float((n >> 20) & 1023u),float(n >> 30));
}
void main(){
  vec4 a = unpackFrame(earlier);
  vec4 b = unpackFrame(later);
  vec3 delta = mod(b.xyz-a.xyz+512.,1024.)-512.;
  vec3 p = fract((a.xyz+0.5+fraction*delta)/1024.)-0.5;
  p.y = -p.y;
  vec3 point = mat3(orbit)*(p-pivot);
  float depth = 1.0-point.z*box/1.65;
  // A soft depth window keeps filaments legible through the foreground.
  float fog = 1.0-smoothstep(.045,.19,abs(point.z));
  float edge = 1.0-smoothstep(.38,.48,length(p));
  if (fog*edge<.001 || depth<.18) {
    gl_Position = vec4(2.,2.,2.,1.);
    gl_PointSize = 1.;
    return;
  }
  float side = max(viewport.x,viewport.y);
  float span = side*box/depth;
  gl_Position = vec4(point.xy * (2.*span/viewport),0.,1.);
  density = mix(a.w,b.w,fraction)/3.;
  float hash = fract(float(gl_VertexID)*.618034);
  diameter = clamp(span*.016,5.,48.);
  star = (.7+1.5*pow(hash,8.))*clamp(1./depth,.75,1.8);
  gain = fog*edge*smoothstep(.18,.58,depth)*clamp(span/1700.,.20,2.);
  gl_PointSize = diameter;
}
`;

const fragmentShader = /* glsl */ `
varying float density;
varying float gain;
varying float diameter;
varying float star;
uniform float late;
void main(){
  vec2 q = gl_PointCoord-.5;
  float d = dot(q,q);
  if(d>.25) discard;
  float bright = density*density;
  float cloud = (.007+.048*bright)*exp(-21.*d);
  float point = (.17+.63*bright)*exp(-2.45*d*diameter*diameter/(star*star));
  vec3 blue = mix(vec3(.46,.36,1.),vec3(.30,.52,1.),late);
  vec3 colour = blue*cloud + vec3(.65,.84,1.)*point;
  gl_FragColor=vec4(colour*gain,1.);
}
`;

export interface VolumeRenderer {
  draw(frame: Frame, scale: number): void;
  dispose(): void;
}

export function volumeRenderer(canvas: HTMLCanvasElement, data: DataView): VolumeRenderer {
  const renderer = new WebGLRenderer({ canvas, alpha: false, antialias: false });
  renderer.setClearColor(0x040716);
  const scene = new Scene();
  const camera = new Camera();
  const uniforms = {
    fraction: { value: 0 },
    box: { value: 1 },
    late: { value: 0 },
    viewport: { value: new Vector2() },
    orbit: { value: new Matrix4() },
    pivot: { value: new Vector3() },
  };
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    depthWrite: false,
    depthTest: false,
    transparent: true,
    blending: AdditiveBlending,
  });
  const geometry = new BufferGeometry();
  const frames = Array.from(
    { length: FRAMES },
    (_, k) =>
      new BufferAttribute(
        new Uint8Array(data.buffer, data.byteOffset + 4 * COUNT * k, 4 * COUNT),
        4,
      ),
  );
  geometry.setDrawRange(0, COUNT);
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);
  return {
    draw(frame, scale) {
      const w = Math.max(1, canvas.clientWidth),
        h = Math.max(1, canvas.clientHeight);
      const d = Math.min(devicePixelRatio, 1.5, 1720 / Math.max(w, h));
      const width = Math.max(1, Math.round(w * d)),
        height = Math.max(1, Math.round(h * d));
      if (canvas.width !== width || canvas.height !== height)
        renderer.setSize(width, height, false);
      const a = frames[frame.step],
        b = frames[frame.step + 1];
      if (!a || !b) return;
      geometry.setAttribute('earlier', a);
      geometry.setAttribute('later', b);
      uniforms.fraction.value = frame.fraction;
      uniforms.box.value = frame.width;
      uniforms.late.value = Math.min(1, scale * 3);
      uniforms.viewport.value.set(width, height);
      uniforms.orbit.value.copy(frame.rotation);
      uniforms.pivot.value.copy(frame.pivot);
      renderer.render(scene, camera);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
