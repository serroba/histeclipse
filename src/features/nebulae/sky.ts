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
uniform float exposure;
uniform highp sampler3D noiseMap;
varying vec3 direction;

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
  gl_FragColor=vec4(sky*exposure,.8);
}`;

export function sky(
  texture: Texture,
  noiseMap: Data3DTexture,
  exposure = 1,
): Mesh<SphereGeometry, ShaderMaterial> {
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
        exposure: { value: exposure },
        noiseMap: { value: noiseMap },
      },
    }),
  );
  dome.renderOrder = -2;
  dome.visible = false;
  return dome;
}
