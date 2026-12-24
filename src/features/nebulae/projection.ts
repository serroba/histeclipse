import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  NormalBlending,
  Points,
  ShaderMaterial,
  Texture,
  Vector3,
} from 'three';
import { sky, turbulence } from './sky';
import type { Cloud } from './cloud';
import type { Nebula } from './catalogue';
import { shade } from './light';
import { gasVolume, grid, gridTexture, looks, type Grid } from './volume';

import { fieldStars, frames } from './fieldStars';
const vertexShader = `
attribute vec3 colour;
attribute float diameter;
uniform float pixels;
uniform highp sampler3D noiseMap;
uniform bool surround;
uniform bool cut;
varying vec3 tint;
varying vec3 centre;
varying float width;
varying float veil;
void main(){
  vec4 eye=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*eye;
  if ((cut && position.z>0.) || (surround && (cut || viewMatrix[2][2]<=.87))) {
    gl_Position=vec4(2.,2.,2.,1.);
    gl_PointSize=1.;
    return;
  }
  float size=diameter*pixels/max(.01,-eye.z);
  gl_PointSize=clamp(size,1.5,80.);
  width=gl_PointSize*(-eye.z)/pixels;
  centre=position;
  veil=0.;
  if(!surround){
    vec3 q=position*.11;
    veil=texture(noiseMap,q).r+.52*texture(noiseMap,q*2.3).r+.26*texture(noiseMap,q*4.8).r-.89;
  }
  tint=colour*min(1.,size*size/(gl_PointSize*gl_PointSize))*smoothstep(.035,.22,-eye.z);
  // Close up, large splats would blur into blotches: the gas volume carries the view there.
  if(!surround) tint*=1.-.85*smoothstep(7.,26.,size);
}`;

// Reproject each fragment of the splat through the fixed reference camera.
// This preserves small stars at high zoom. The current camera only sets the
// orientation of the splat, so texture coordinates stay anchored during orbit.
const fragmentShader = `
uniform sampler2D field;
uniform bool cut;
uniform vec4 frame;
uniform bool loaded;
uniform bool surround;
varying vec3 tint;
varying vec3 centre;
varying float width;
varying float veil;
void main(){
  vec2 p=(gl_PointCoord-.5)*vec2(2.,-2.);
  float soft=max(0.,1.-dot(p,p));
  if(soft<=0.) discard;
  float peak=max(tint.r,max(tint.g,tint.b));
  if(!loaded){
    gl_FragColor=vec4(tint,peak)*soft*soft;
    return;
  }
  vec3 world=centre+(vec3(p,0.)*mat3(viewMatrix))*(width*.5);
  vec2 uv=frame.xy+world.xy*frame.zw/(1.-world.z/3.12);
  vec2 edge=min(uv,1.-uv);
  float inside=smoothstep(.0,.13,min(edge.x,edge.y));
  float facing=viewMatrix[2][2];
  float front=smoothstep(.85,1.,facing);
  float oblique=smoothstep(.0,.12,1.-facing);
  vec3 photo=texture2D(field,uv,(surround ? 4. : .5)*oblique).rgb;
  #if defined(HH47) || defined(SN1987A)
    // Keep emission on the jet and rings as their projected silhouettes separate.
    if(!surround){
      vec3 lit=tint/max(.001,peak);
      float glow=.48+.57*smoothstep(.01,.12,peak)+.67*veil;
      vec3 emission=lit*glow;
      vec3 colour=mix(emission,photo,inside*mix(.26,.96,front));
      float alpha=soft*soft*min(1.,peak*2.8);
      gl_FragColor=vec4(colour*alpha,alpha);
      return;
    }
  #endif
  float a;
  vec3 rgb;
  if(surround){
    float taper=1.-smoothstep(.23,.58,length(uv-.5));
    taper*=smoothstep(.87,1.,facing);
    a=soft*soft*peak*inside*taper*front*front;
    rgb=photo*(1.-.55*oblique);
  }else{
    // Extend the image colours through depth. The extra texture varies
    // with world position, so ridges stay attached as the eye moves.
    vec2 side=.5+.41*sin(world.zy*2.7+world.x*vec2(1.8,-.7));
    vec3 detail=texture2D(field,side,.25).rgb;
    vec3 body=mix(detail,photo,.68*inside);
    float light=smoothstep(.01,.12,peak);
    vec3 lit=tint/max(.001,peak);
    vec3 shade=body*(.64+.58*light)+lit*(.035+.15*light);
    #ifdef PILLARS
      // Warm sunward faces and blue shadows follow the sculpture lighting.
      shade+=lit*(.08+.22*light);
    #endif
    #ifdef CARINA
      // Preserve the cool cavity of Gum 31 within the warmer rim.
      shade+=vec3(.065,.16,.26)*(1.-smoothstep(.54,.87,length(world)));
    #endif
    shade*=.63+.84*smoothstep(-.24,.34,veil);
    float weight=inside*front*(cut ? .28 : 1.);
    rgb=mix(shade,photo,weight);
    if(peak>1.) rgb=vec3(1.,.97,.9);
    a=soft*min(1.,peak*(3.8+1.2*front)+.01);
    // Turned away from the picture, the gas volume carries the body; splats on top would only
    // sprinkle grain over it. Stars stay.
    if(peak<=.5) a*=front;
  }
  gl_FragColor=vec4(rgb*a,a);
}`;

// A diffuse, folded volume surrounding the main structures. Vary its depth
// coherently so nearby knots move together while orbiting.
function surroundings(id: Nebula['id']) {
  // Jitter one sample per cell. Even coverage lets us use smaller splats.
  const columns = 256,
    rows = 250;
  const count = columns * rows;
  const xyz = new Float32Array(count * 3),
    rgb = new Float32Array(count * 3),
    sizes = new Float32Array(count);
  let seed = 31;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    const x = (2 * ((i % columns) + random())) / columns - 1,
      y = (2 * (Math.floor(i / columns) + random())) / rows - 1;
    const r = Math.hypot(x, y);
    const fold = Math.sin(7 * x + Math.cos(5 * y)) * Math.cos(6 * y - 2 * x);
    const z = -0.68 + 0.28 * fold + 0.065 * (random() - 0.5);
    const span = id === 'carina' ? 1.76 : 1.44;
    const scale = span * (1 - z / 3.12);
    xyz.set([x * scale, y * scale, z], 3 * i);
    const strength = Math.min(1, Math.max(0, (1 + 0.05 * fold - r) * 3));
    rgb.fill(0.83 * strength, 3 * i, 3 * i + 3);
    sizes[i] = 0.036 * scale;
  }
  return { xyz, rgb, sizes };
}

function geometry({ xyz, rgb, sizes }: Pick<Cloud, 'xyz' | 'rgb' | 'sizes'>) {
  const data = new BufferGeometry();
  data.setAttribute('position', new BufferAttribute(xyz, 3));
  data.setAttribute('colour', new BufferAttribute(rgb, 3));
  data.setAttribute('diameter', new BufferAttribute(sizes, 1));
  return data;
}

export interface Particles {
  atmosphere: ReturnType<typeof sky>;
  gas: Points;
  dust: Points;
  /** The gas as a volume: drawn offscreen at a lower resolution (scene.ts). */
  volume: ReturnType<typeof gasVolume>;
  pixels: { value: number };
  cut: { value: boolean };
  listen(draw: () => void): void;
  dispose(): void;
}

/** Voxels along each side of a nebula's gas grid: fewer on a phone, where building it costs more. */
const gridSize = () => (window.innerWidth < 700 ? 72 : 96);

/**
 * Each nebula's gas grid, built once a page: its cloud is the same every time it opens, so going
 * back to a nebula skips the binning, blurring and lighting (a phone's main thread for a moment).
 */
const grids = new Map<string, Grid>();
function gasGrid(cloud: Cloud, id: Nebula['id']): Grid {
  const size = gridSize(),
    key = id + ':' + String(size);
  const known = grids.get(key);
  if (known) return known;
  const box = grid(cloud.xyz, cloud.rgb, size, looks[id].solid);
  if (id !== 'hh47') shade(box, cloud.light);
  grids.set(key, box);
  return box;
}

export function particles(cloud: Cloud, id: Nebula['id'], photo: HTMLImageElement): Particles {
  const pixels = { value: 1 },
    cut = { value: false },
    loaded = { value: false };
  const texture = new Texture(photo);
  const noiseMap = turbulence();
  const atmosphere = sky(texture, noiseMap, id === 'sn1987a' ? 0.32 : 1);
  const stars = id === 'hh47' || id === 'sn1987a' ? undefined : fieldStars(id, cut, pixels);
  if (stars) atmosphere.add(stars);
  const uniforms = {
    noiseMap: { value: noiseMap },
    pixels,
    cut,
    loaded,
    field: { value: texture },
    frame: { value: frames[id] },
  };
  const box = gasGrid(cloud, id);
  const gasMap = gridTexture(box);
  const volume = gasVolume(id, box, {
    noiseMap: uniforms.noiseMap,
    cut,
    source: { value: new Vector3(...cloud.light) },
    gas: { value: gasMap },
    steps: { value: 96 },
  });
  function layer(surround: boolean) {
    const material = new ShaderMaterial({
      defines: { [id.toUpperCase()]: 1 },
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      blending: surround ? NormalBlending : AdditiveBlending,
      uniforms: { ...uniforms, surround: { value: surround } },
      vertexShader,
      fragmentShader,
    });
    return new Points(geometry(surround ? surroundings(id) : cloud), material);
  }
  const gas = layer(false),
    dust = layer(true);
  dust.renderOrder = -1;
  dust.visible = false;
  const events = new AbortController();
  return {
    atmosphere,
    gas,
    dust,
    volume,
    pixels,
    cut,
    listen(draw) {
      const expose = () => {
        texture.needsUpdate = true;
        loaded.value = true;
        gas.material.blending = NormalBlending;
        atmosphere.visible = true;
        dust.visible = true;
        draw();
      };
      if (photo.naturalWidth) expose();
      else photo.addEventListener('load', expose, { once: true, signal: events.signal });
    },
    dispose() {
      events.abort();
      for (const layer of [gas, dust, stars, atmosphere, volume]) {
        if (!layer) continue;
        layer.material.dispose();
        layer.geometry.dispose();
      }
      texture.dispose();
      noiseMap.dispose();
      gasMap.dispose();
    },
  };
}
