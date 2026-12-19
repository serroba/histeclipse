import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { element } from '../../ui/dom';
import type { Nebula } from './catalogue';
import type { Cloud } from './cloud';
export { volume } from './cloud';

export interface Model {
  reset(): void;
  zoom(factor: number): void;
  side(): void;
  slice(): void;
  dispose(): void;
}

function particles(cloud: Cloud) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(cloud.xyz, 3));
  geometry.setAttribute('colour', new BufferAttribute(cloud.rgb, 3));
  geometry.setAttribute('diameter', new BufferAttribute(cloud.sizes, 1));
  const pixels = { value: 1 },
    cut = { value: false };
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    blending: AdditiveBlending,
    uniforms: { pixels, cut },
    vertexShader: `
     attribute vec3 colour;
     attribute float diameter;
     uniform float pixels;
     uniform bool cut;
     varying vec3 tint;
     void main(){
       vec4 eye=modelViewMatrix*vec4(position,1.);
       gl_Position=projectionMatrix*eye;
       if(cut && position.z>0.) gl_Position=vec4(2.,2.,2.,1.);
       float size=diameter*pixels/max(.01,-eye.z);
       gl_PointSize=clamp(size,1.5,80.);
       tint=colour*min(1.,size*size/(gl_PointSize*gl_PointSize))*smoothstep(.035,.22,-eye.z);
     }`,
    fragmentShader: `
     varying vec3 tint;
     void main(){
       vec2 p=gl_PointCoord*2.-1.;
       float soft=max(0.,1.-dot(p,p));
       // Premultiplied RGB needs matching coverage for browser compositing.
       vec3 rgb=tint*soft*soft;
       gl_FragColor=vec4(rgb,max(rgb.r,max(rgb.g,rgb.b)));
     }`,
  });
  return {
    points: new Points(geometry, material),
    pixels,
    cut,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

type Select = (name?: string, detail?: string) => void;

function markers(field: HTMLElement, cloud: Cloud, camera: PerspectiveCamera, select: Select) {
  const tags = cloud.landmarks.map(({ name, detail, at }) => {
    const label = element(
      'button',
      { type: 'button', class: 'neb-tag', 'aria-pressed': 'false' },
      name,
    );
    label.addEventListener('click', () => {
      const active = label.getAttribute('aria-pressed') !== 'true';
      for (const tag of tags)
        tag.label.setAttribute('aria-pressed', String(active && tag.label === label));
      if (active) select(name, detail);
      else select();
    });
    field.append(label);
    return { label, at: new Vector3(...at) };
  });
  return {
    place(cut: boolean) {
      for (const { label, at } of tags) {
        const pos = at.clone().project(camera);
        label.hidden =
          (cut && at.z > 0) ||
          Math.abs(pos.z) > 1 ||
          Math.abs(pos.x) > 0.96 ||
          Math.abs(pos.y) > 0.96;
        label.style.left = String(50 + pos.x * 50) + '%';
        label.style.top = String(50 - pos.y * 50) + '%';
      }
    },
    dispose() {
      for (const { label } of tags) label.remove();
    },
  };
}

export function createModel(
  field: HTMLElement,
  id: Nebula['id'],
  cloud: Cloud,
  select: Select,
  leave?: () => void,
): Model {
  const renderer = new WebGLRenderer({ alpha: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.01, 30);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label', '3D model. Drag to orbit, pinch or scroll to zoom.');
  field.append(canvas);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = 0.09;
  const model = particles(cloud);
  scene.add(model.points);
  const tags = markers(field, cloud, camera, select);
  let distance = 3;
  const draw = () => {
    renderer.render(scene, camera);
    tags.place(model.cut.value);
  };
  function angle(yaw: number, pitch: number) {
    camera.position.set(Math.sin(yaw), pitch, Math.cos(yaw)).setLength(distance);
    controls.update();
    draw();
  }
  const fit = () => {
    const w = field.clientWidth,
      h = field.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(3, window.devicePixelRatio, Math.sqrt(5000000 / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const before = distance;
    distance = 3.12 / Math.min(1, camera.aspect);
    controls.maxDistance = distance * 1.8;
    camera.position.multiplyScalar(distance / before);
    model.pixels.value = canvas.height / (2 * Math.tan(Math.PI / 9));
    draw();
  };
  const observer = new ResizeObserver(fit);
  observer.observe(field);
  fit();
  angle(id === 'pillars' ? -0.48 : 0.48, 0.24);
  controls.addEventListener('change', () => {
    draw();
    if (camera.position.length() >= controls.maxDistance * 0.9999) leave?.();
  });
  return {
    reset() {
      angle(0, 0);
    },
    side() {
      angle(Math.PI / 2, 0);
    },
    slice() {
      model.cut.value = !model.cut.value;
      draw();
    },
    zoom(factor) {
      camera.position.multiplyScalar(1 / factor);
      controls.update();
    },
    dispose() {
      observer.disconnect();
      controls.dispose();
      model.dispose();
      tags.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
