import {
  BackSide,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  type Texture,
  Data3DTexture,
  RepeatWrapping,
  RedFormat,
  LinearFilter,
} from 'three';
import type { Nebula } from './catalogue';

// A small repeatable 3D noise field shared by gas and distant dust.
export function turbulence(): Data3DTexture {
  const size = 64;
  const bytes = new Uint8Array(size ** 3);
  let seed = 1888;
  for (let i = 0; i < bytes.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    bytes[i] = seed >>> 24;
  }
  const tex = new Data3DTexture(bytes, size, size, size);
  tex.format = RedFormat;
  tex.wrapS = tex.wrapT = tex.wrapR = RepeatWrapping;
  tex.magFilter = tex.minFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// The telescope provides a palette, not a panoramic observation. Sample broad
// colour variations on a fixed sphere beyond the model. Using
// unit directions instead of longitude keeps the poles and seam continuous.
const vertexShader = `
varying vec3 direction;
void main(){
  direction=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader = `
uniform sampler2D field;
uniform float abundance;
uniform highp sampler3D noiseMap;
varying vec3 direction;

float hash(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float stars(vec3 p){
  vec3 cell=floor(p);
  float h=hash(cell);
  vec3 jitter=vec3(hash(cell+13.),hash(cell+45.),hash(cell+76.));
  vec3 d=fract(p)-.28-.44*jitter;
  float power=hash(cell+108.);
  float radius=dot(d,d);
  float core=max(0.,1.-radius*(23.-10.*power));
  float glow=max(0.,1.-radius*6.);
  float strength=.38+power*power;
  return step(1.-abundance,h)*strength*(core*core+.15*glow*glow);
}
float dust(vec3 p){
  return texture(noiseMap,p).r-.5;
}
void main(){
  vec3 n=normalize(direction);
  vec3 q=n*.095;
  vec3 flow=vec3(dust(q),dust(q.yzx+1.3),dust(q.zxy+2.6));
  vec3 p=q+.018*flow;
  float folds=dust(p)+.53*dust(2.1*p)+.28*dust(4.3*p)+.16*dust(8.7*p)+.095*dust(17.4*p);
  float rim=1.-smoothstep(0.,.17,abs(folds-.14));
  vec2 uv=.5+.78*flow.xy+.11*vec2(dust(3.8*p),dust(3.8*p.zxy));
  vec3 haze=textureLod(field,uv,6.5).rgb;
  vec3 sky=haze*(.14+.46*smoothstep(-.32,.51,folds)+.10*rim);
  sky*=1.+.29*dust(32.4*p)+.16*dust(65.3*p);
  float sparkle=stars(n*185.)+.42*stars(n*310.);
  sky+=sparkle*mix(vec3(.58,.76,1.),vec3(1.,.83,.61),hash(floor(n*45.)));
  gl_FragColor=vec4(sky,.8);
}`;

export function sky(
  id: Nebula['id'],
  texture: Texture,
  noiseMap: Data3DTexture,
): Mesh<SphereGeometry, ShaderMaterial> {
  const abundance = { carina: 0.24, pillars: 0.19, lagoon: 0.028 };
  const dome = new Mesh(
    new SphereGeometry(14, 48, 32),
    new ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: BackSide,
      depthWrite: false,
      transparent: true,
      uniforms: {
        field: { value: texture },
        noiseMap: { value: noiseMap },
        abundance: { value: abundance[id] },
      },
    }),
  );
  dome.renderOrder = -2;
  dome.visible = false;
  return dome;
}
