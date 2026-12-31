import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Camera,
  Color,
  Matrix4,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import type { LayerHost } from '../../globe/layerHost';
import type { FigureSource } from './figureSources';
import { gaiaDrawn } from './gaiaLight';
import { armEnds, galaxyModel, positionsAt } from '../../astro/galaxyModel';
import type { StarFile } from './starFile';
import { galaxyToSky, type FigureFrame } from './figureProjection';

// Apply the same perspective and sky projection as the interactive landmarks.
// Catalogue stars use apparent magnitude. Model particles trace density only.
const vertexShader = `
uniform mat4 observer;
uniform float stereo, focal, density, stepOut, reach, contrast;
uniform vec2 origin, viewport;
#ifndef GAIA
attribute vec3 tint;
#endif
attribute float magnitude;
varying vec4 light;
void main(){
 vec3 p=(observer*vec4(position,1.)).xyz;
 float d=-p.z+stereo*length(p);
 vec2 pixel=origin+vec2(p.x,-p.y)*focal/max(d,1e-6);
 gl_Position=vec4(pixel/viewport*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
 if(d<=0. || (p.z>=0. && stereo<.3)) gl_Position=vec4(2.,2.,2.,1.);
 #ifdef GAIA
 // The tint identifies the survey. Fade the sampling boundary, and
 // let brighter sources stand out without swamping the view from afar.
 float edge=1.-smoothstep(.75,1.,length(position)/reach);
 float bright=clamp((4.-magnitude)*.14,0.,1.);
 gl_PointSize=density*(2.1+bright*1.5);
 light=vec4(.18,1.,.73,edge*(.32+.55*bright));
 #elif defined(DISC)
 float diameter=max(4.1,min(viewport.x,viewport.y)*.009)*(2.3-1.3*smoothstep(1.25,2.,stepOut));
 gl_PointSize=density*diameter;
 light=vec4(tint,contrast*magnitude*smoothstep(.65,1.3,stepOut));
 #else
 float mag=magnitude+5.*log(max(.0001,length(p)/32.616))/log(10.);
 float brightness=clamp((10.+2.*stepOut-mag)*.125,0.,1.);
 gl_PointSize=density*(1.6+4.5*brightness);
 light=vec4(tint,brightness*.76*(1.-smoothstep(.88,1.48,stepOut)));
 #endif
}`;
const fragmentShader = `
varying vec4 light;
void main(){
 vec2 r=gl_PointCoord-.5;
 float glow=exp(-dot(r,r)*23.);
 gl_FragColor=vec4(light.rgb,light.a*glow);
 #include <colorspace_fragment>
}`;

function disc() {
  const model = galaxyModel();
  const positions = positionsAt(model, 0);
  const colours = new Float32Array(positions.length);
  const weight = new Float32Array(model.count);
  const palette = {
    young: new Color('#77b4ff'),
    thin: new Color('#b9caff'),
    thick: new Color('#f9d7ae'),
    bar: new Color('#ffce85'),
    bulge: new Color('#ffe1b9'),
  };
  const point = new Vector3();
  model.points.forEach(({ population, radius, arm, azimuth }, i) => {
    weight[i] =
      arm !== null
        ? 0.068 * armEnds(arm, azimuth)
        : population === 'bulge' || population === 'bar'
          ? 0.012
          : 0.024 + 0.06 * Math.min(1, radius / 7);
    point
      .fromArray(positions, i * 3)
      .applyMatrix4(galaxyToSky)
      .toArray(positions, i * 3);
    palette[population].toArray(colours, i * 3);
  });
  return { positions, colours, weight };
}

function cloud(
  uniforms: ShaderMaterial['uniforms'],
  {
    positions,
    colours,
    absolute,
    weight,
  }: {
    positions: Float32Array;
    colours?: Float32Array;
    weight?: Float32Array;
    absolute?: Float32Array;
  },
) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  if (colours) geometry.setAttribute('tint', new BufferAttribute(colours, 3));
  if (weight) geometry.setAttribute('magnitude', new BufferAttribute(weight, 1));
  if (absolute) geometry.setAttribute('magnitude', new BufferAttribute(absolute, 1));
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    defines: !colours ? { GAIA: 1 } : absolute ? {} : { DISC: 1 },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

function observerUniforms(density: number) {
  return {
    observer: { value: new Matrix4() },
    origin: { value: new Vector2() },
    viewport: { value: new Vector2() },
    focal: { value: 1 },
    stereo: { value: 1 },
    density: { value: density },
    stepOut: { value: 0 },
    reach: { value: 1 },
    contrast: { value: 1 },
  };
}

function overlayPass(renderer: WebGLRenderer): LayerHost['drawOver'] {
  return (layer, observer) => {
    renderer.autoClear = false;
    try {
      renderer.render(layer, observer);
    } finally {
      renderer.autoClear = true;
    }
  };
}
interface Backdrop {
  paint: (frame: FigureFrame, width: number, height: number) => void;
  drawOver: LayerHost['drawOver'];
  dispose: () => void;
}

export function figureBackdrop(
  field: HTMLElement,
  load: StarFile['stars'],
  source: FigureSource = { mode: 'Model', sample: null },
): Backdrop | undefined {
  const canvas = document.createElement('canvas');
  const context =
    typeof WebGL2RenderingContext === 'undefined'
      ? null
      : canvas.getContext('webgl2', { alpha: true });
  if (!context) return;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true });
  const camera = new Camera();
  const scene = new Scene();
  const density = Math.min(2, window.devicePixelRatio);
  renderer.setPixelRatio(density);
  field.append(canvas);
  const uniforms = observerUniforms(density);
  let closed = false;
  let step = 0;
  let gaia: ReturnType<typeof cloud> | undefined;
  let galaxy: ReturnType<typeof cloud> | undefined;
  let nearby: ReturnType<typeof cloud> | undefined;
  void load().then((data) => {
    if (closed || !data) return;
    nearby = cloud(uniforms, data);
    nearby.visible = source.mode === 'Model' && step < 1.48;
    scene.add(nearby);
    if (step < 1.48) renderer.render(scene, camera);
  });
  function paint(frame: FigureFrame, width: number, height: number) {
    const size = uniforms.viewport.value;
    if (size.x !== width || size.y !== height) {
      size.set(width, height);
      renderer.setSize(width, height, false);
    }
    uniforms.observer.value.copy(frame.view);
    uniforms.origin.value.set(frame.offset.x, frame.offset.y);
    uniforms.focal.value = frame.scale;
    uniforms.stereo.value = frame.stereo;
    step = frame.step;
    uniforms.stepOut.value = step;
    updateClouds(frame, width);
    renderer.render(scene, camera);
  }
  function updateClouds(frame: FigureFrame, width: number) {
    const { mode, sample } = source;
    uniforms.contrast.value =
      (mode === 'Both' ? 0.48 : 1) * Math.max(0, Math.min(1, (2.48 - step) * 3));
    if (!galaxy && mode !== 'Gaia' && step > 0.65) {
      galaxy = cloud(uniforms, disc());
      scene.add(galaxy);
    }
    if (galaxy) galaxy.visible = mode !== 'Gaia' && step > 0.65 && step < 2.48;
    if (nearby) nearby.visible = mode === 'Model' && step < 1.48;
    if (!sample) return;
    if (!gaia) {
      gaia = cloud(uniforms, sample);
      scene.add(gaia);
      uniforms.reach.value = sample.reach;
    }
    gaia.visible = mode !== 'Model';
    // Positions are already relative to the Sun on the observer's J2000 axes.
    // As the sample shrinks on screen use a fair prefix in catalogue order.
    const radius = (sample.reach * width) / frame.across;
    gaia.geometry.setDrawRange(0, gaiaDrawn(sample.count, radius));
  }
  function dispose() {
    closed = true;
    for (const layer of [nearby, galaxy, gaia]) {
      layer?.geometry.dispose();
      layer?.material.dispose();
    }
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return {
    paint,
    dispose,
    drawOver: overlayPass(renderer),
  };
}
