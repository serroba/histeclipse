import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  OrthographicCamera,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Nebula } from './catalogue';
import { volume } from './cloud';

export interface Model {
  reset(): void;
  zoom(factor: number): void;
  dispose(): void;
}

function samples(photo: HTMLImageElement) {
  const buffer = document.createElement('canvas');
  const scale = 640 / Math.max(photo.naturalWidth, photo.naturalHeight);
  buffer.width = Math.round(photo.naturalWidth * scale);
  buffer.height = Math.round(photo.naturalHeight * scale);
  const context = buffer.getContext('2d');
  if (!context) throw new Error('Image sampling unavailable');
  context.drawImage(photo, 0, 0, buffer.width, buffer.height);
  return context.getImageData(0, 0, buffer.width, buffer.height);
}

function cloudMaterial(size: { value: number }) {
  return new ShaderMaterial({
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { spacing: size },
    vertexShader: `
      attribute vec3 colour;
      uniform float spacing;
      varying vec3 tint;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        gl_PointSize = max(2., spacing * mix(5.6, 2.8, smoothstep(0.72, 1., max(colour.r, max(colour.g,colour.b)))));
        tint = colour * (spacing * spacing * 3.82 / (gl_PointSize * gl_PointSize));
      }`,
    fragmentShader: `
      varying vec3 tint;
      void main() {
        vec2 p = gl_PointCoord * 2. - 1.;
        float soft = max(0., 1. - dot(p,p));
        gl_FragColor = vec4(tint * soft * soft, 0.);
      }`,
  });
}

export function createModel(
  field: HTMLElement,
  photo: HTMLImageElement,
  id: Nebula['id'],
  leave?: () => void,
): Model {
  const image = samples(photo);
  const cloud = volume(image, id);
  const renderer = new WebGLRenderer({ alpha: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
  camera.position.z = 5;
  const canvas = renderer.domElement;
  canvas.setAttribute(
    'aria-label',
    'Illustrative 3D cloud. Drag to orbit, pinch or scroll to zoom.',
  );
  field.append(canvas);
  const controls = new OrbitControls(camera, canvas);
  controls.minZoom = 0.55;
  controls.maxZoom = 6;
  controls.zoomToCursor = true;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(cloud.xyz, 3));
  geometry.setAttribute('colour', new BufferAttribute(cloud.rgb, 3));
  const size = { value: 1 };
  const material = cloudMaterial(size);
  scene.add(new Points(geometry, material));
  const draw = () => {
    size.value = (canvas.height * camera.zoom) / (camera.top * 640);
    renderer.render(scene, camera);
    if (camera.zoom <= controls.minZoom) leave?.();
  };
  const fit = () => {
    const w = field.clientWidth,
      h = field.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.setSize(w, h, false);
    const units = Math.max(image.width / w, image.height / h) / 640;
    camera.top = h * units;
    camera.bottom = -camera.top;
    camera.right = w * units;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    draw();
  };
  const observer = new ResizeObserver(fit);
  observer.observe(field);
  controls.addEventListener('change', draw);
  fit();
  return {
    reset() {
      controls.reset();
      draw();
    },
    zoom(factor) {
      camera.zoom = Math.min(controls.maxZoom, Math.max(controls.minZoom, camera.zoom * factor));
      camera.updateProjectionMatrix();
      draw();
    },
    dispose() {
      observer.disconnect();
      controls.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
