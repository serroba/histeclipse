import {
  Camera,
  Data3DTexture,
  Euler,
  LinearFilter,
  Matrix4,
  Mesh,
  PlaneGeometry,
  RedFormat,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  TextureLoader,
  Vector2,
  Vector3,
  type WebGLRenderer,
} from 'three';
import type { Pose } from './volumeTracks';
import { LIGHT } from './journeyTime';
import { smooth } from './pullback';

// A seeded volume for the illustrative plasma. Sample along the camera rays so
// nearby structure moves faster than the far field as the viewpoint changes.
function noise() {
  const n = 64;
  let seed = 1950;
  const values = Uint8Array.from({ length: n ** 3 }, () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed >>> 24;
  });
  const texture = new Data3DTexture(values, n, n, n);
  texture.format = RedFormat;
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// The Planck texture is equirectangular. From inside the sky, increasing
// right ascension runs left and the north celestial pole is up.
const fragmentShader = /* glsl */ `
uniform highp sampler3D field;
uniform sampler2D sky;
uniform mat4 look;
uniform float lens;
uniform float time;
uniform float reveal;
uniform float contrast;
uniform vec2 aspect;
varying vec2 plane;
const float PI=3.141592653589793;
float cloud(vec3 p){
  return texture(field,p).r*.50 + texture(field,p*2.07).r*.26
        +texture(field,p*4.17).r*.15+texture(field,p*8.35).r*.09;
}
vec3 plasma(vec3 ray) {
  float heat=1.-smoothstep(1.1,3.8,time);
  float flash=smoothstep(0.,.44,time)*(1.-smoothstep(.48,1.52,time));
  float scale=.13+.38*exp(-time*1.18);
  vec3 eye=vec3(.31,.37,.65)+look[2].xyz*.024+vec3(.013,-.009,.02)*time;
  float light=0.;
  float transmission=1.;
  for(int i=0;i<10;i++) {
    float depth=.26+.091*float(i);
    vec3 pos=eye+ray*depth*scale;
    float fold=cloud(pos*.61+time*.004);
    float density=cloud(pos+vec3(.10,.04,.08)*(fold-.5));
    float opacity=smoothstep(.32,.69,density)*.37;
    light+=transmission*opacity*(density-.34);
    transmission*=1.-opacity;
  }
  float value=smoothstep(.084,.345,light+flash*.064);
  vec3 hot=mix(vec3(.12,.18,.52),vec3(.64,.82,1.),smoothstep(.0,.68,value));
  vec3 warm=mix(vec3(.38,.045,.012),vec3(1.,.56,.13),smoothstep(.0,.67,value));
  return mix(mix(warm,hot,heat),vec3(1.,.98,.89),smoothstep(.56,1.,value));
}
vec3 afterglow(vec3 ray){
  vec2 uv=vec2(.5+atan(-ray.x,-ray.z)/(2.*PI),.5+asin(clamp(ray.y,-1.,1.))/PI);
  float ripple=(texture2D(sky,uv).r*255.-128.)/127.;
  float l=clamp(.54+ripple*.66,0.,1.);
  vec3 gold=mix(vec3(.35,.036,.009),vec3(1.,.65,.23),smoothstep(0.,.57,l));
  gold=mix(gold,vec3(1.,.98,.84),smoothstep(.48,.99,l));
  vec3 opposite=ripple<0.?vec3(.06,.27,.65):vec3(.83,.085,.02);
  vec3 diverging=mix(vec3(.97,.89,.69),opposite,smoothstep(0.,.78,abs(ripple)));
  return mix(gold,diverging,contrast);
}
void main() {
  vec3 dir=mat3(look)*normalize(vec3(plane*aspect*lens,-1.));
  vec3 colour=vec3(0.);
  if(reveal<1.) colour=plasma(dir);
  if(reveal>0.) colour=mix(colour,afterglow(dir),reveal);
  gl_FragColor=vec4(colour*(1.-smoothstep(4.2,6.3,time)),1.);
}
`;

function look(pose: Pose) {
  return new Matrix4().makeRotationFromEuler(new Euler(pose.pitch, pose.yaw, 0, 'YXZ'));
}

// x and y are displacements from the centre in units of the longer side.
export function centreSky(pose: Pose, x: number, y: number): void {
  const ray = new Vector3((2.4 * x) / pose.zoom, (2.4 * y) / pose.zoom, -1)
    .normalize()
    .applyMatrix4(look(pose));
  pose.yaw = Math.atan2(-ray.x, -ray.z);
  pose.pitch = Math.asin(Math.max(-1, Math.min(1, ray.y)));
  pose.zoom = Math.min(5, pose.zoom * 1.35);
}

export function firstLight(refresh: () => void): {
  draw(
    renderer: WebGLRenderer,
    canvas: HTMLCanvasElement,
    t: number,
    pose: Pose,
    contrast: boolean,
  ): 'plasma' | 'planck';
  dispose(): void;
} {
  const scene = new Scene();
  const camera = new Camera();
  let loaded = false,
    closed = false;
  const sky = new TextureLoader().load(
    import.meta.env.BASE_URL + 'textures/cmb-planck.webp',
    () => {
      loaded = true;
      if (!closed) refresh();
    },
  );
  sky.wrapS = RepeatWrapping;
  sky.generateMipmaps = false;
  sky.minFilter = LinearFilter;
  const uniforms = {
    sky: { value: sky },
    field: { value: noise() },
    look: { value: new Matrix4() },
    aspect: { value: new Vector2() },
    time: { value: 0 },
    reveal: { value: 0 },
    lens: { value: 1 },
    contrast: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader:
      'varying vec2 plane; void main(){plane=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader,
  });
  const plane = new PlaneGeometry(2, 2);
  const surface = new Mesh(plane, material);
  surface.frustumCulled = false;
  scene.add(surface);
  return {
    draw(
      renderer: WebGLRenderer,
      canvas: HTMLCanvasElement,
      t: number,
      pose: Pose,
      contrast: boolean,
    ) {
      const side = Math.max(1, canvas.width, canvas.height);
      uniforms.aspect.value.set(canvas.width / side, canvas.height / side);
      uniforms.look.value.copy(look(pose));
      uniforms.time.value = t;
      uniforms.lens.value = 1.2 / pose.zoom;
      uniforms.contrast.value = Number(contrast);
      uniforms.reveal.value = loaded ? smooth(3.35, LIGHT, t) : 0;
      renderer.render(scene, camera);
      return loaded && t >= LIGHT ? 'planck' : 'plasma';
    },
    dispose() {
      closed = true;
      sky.dispose();
      uniforms.field.value.dispose();
      plane.dispose();
      material.dispose();
    },
  };
}
