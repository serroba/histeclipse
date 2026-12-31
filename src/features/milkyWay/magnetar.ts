import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  LineSegments,
  MathUtils,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { seeded } from '../../astro/galaxyModel';
import { MAGNETAR_START } from '../../state/slices/sheets';
import { FLASH, IGNITION } from './flareTime';
import { FIELD, FIELD_VERTEX, HALO, HALO_VERTEX, SURFACE, SURFACE_VERTEX } from './magnetarShaders';

/** A dipole field line follows r = L sin² θ in magnetic coordinates.
 * Stop at the surface (r = 1) at both ends. Bundle neighbouring lines
 * together so the changing twist remains legible against the star. */
function fieldLines() {
  const random = seeded(1806);
  const vertices: number[] = [];
  const strength: number[] = [];
  const edges: number[] = [];
  for (let bundle = 0; bundle < 32; bundle++) {
    const longitude = bundle * 2.4;
    const extent = 1.27 + 1.65 * random();
    for (let strand = 0; strand < 7; strand++) {
      const phi = longitude + 0.085 * random();
      const l = extent + 0.13 * random();
      const foot = Math.asin(1 / Math.sqrt(l));
      for (let i = 0; i <= 80; i++) {
        const theta = foot + ((Math.PI - 2 * foot) * i) / 80;
        const r = l * Math.sin(theta) ** 2;
        const s = r * Math.sin(theta);
        const index = strength.length;
        vertices.push(s * Math.cos(phi), r * Math.cos(theta), s * Math.sin(phi));
        strength.push(strand === 0 ? 0.96 : 0.23);
        if (i > 0) edges.push(index - 1, index);
      }
    }
  }
  const lines = new BufferGeometry();
  lines.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  lines.setAttribute('strength', new Float32BufferAttribute(strength, 1));
  lines.setIndex(edges);
  return lines;
}

function stars() {
  const random = seeded(2004);
  const points = new BufferGeometry();
  const positions = Array.from({ length: 4800 }, () => 16 * random() - 8);
  points.setAttribute('position', new Float32BufferAttribute(positions, 3));
  return new Points(points, new PointsMaterial({ color: 0x7295cf, size: 1.5, depthWrite: false }));
}

interface Magnetar {
  draw(tick: number, scale: number, dx: number, dy: number): void;
  dispose(): void;
}

function rendererFor(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const width = Math.min(
    1080,
    Math.max(600, Math.round(canvas.clientWidth * window.devicePixelRatio)),
  );
  renderer.setSize(width, Math.round(width / 1.2), false);
  return renderer;
}

export function magnetar(canvas: HTMLCanvasElement): Magnetar | undefined {
  const renderer = rendererFor(canvas);
  if (!renderer) return;
  const scene = new Scene();
  const camera = new OrthographicCamera(-2.4, 2.4, 2, -2, 0.1, 40);
  camera.position.z = 16;
  const controls = new OrbitControls(camera, canvas);
  controls.enableZoom = false;
  controls.enablePan = false;
  const flash = { value: 0 };
  const twist = { value: 0 };
  const radius = { value: 1 };
  const wave = { value: 0 };
  const star = new Mesh(
    new SphereGeometry(1, 96, 64),
    new ShaderMaterial({
      uniforms: { flash },
      vertexShader: SURFACE_VERTEX,
      fragmentShader: SURFACE,
    }),
  );
  const emission = { transparent: true, blending: AdditiveBlending, depthWrite: false };
  const field = new LineSegments(
    fieldLines(),
    new ShaderMaterial({
      ...emission,
      uniforms: { twist },
      vertexShader: FIELD_VERTEX,
      fragmentShader: FIELD,
    }),
  );
  const halo = new Mesh(
    new PlaneGeometry(10, 10),
    new ShaderMaterial({
      ...emission,
      uniforms: { flash, radius, wave },
      vertexShader: HALO_VERTEX,
      fragmentShader: HALO,
    }),
  );
  const system = new Group();
  system.add(star, field);
  const sky = stars();
  sky.renderOrder = -1;
  scene.add(system, sky, halo);
  const render = () => {
    renderer.render(scene, camera);
  };
  controls.addEventListener('change', render);
  return {
    draw(tick, scale, dx, dy) {
      camera.setViewOffset(1, 1, -dx, -dy, 1, 1);
      const turn = MathUtils.smoothstep(tick, MAGNETAR_START, -20);
      const release = MathUtils.smoothstep(tick, FLASH - 8, FLASH + 35);
      system.rotation.set(0.3 + turn * 0.34, turn * 0.65, -0.56);
      system.scale.setScalar(scale);
      radius.value = scale;
      twist.value = 1.36 * (1 - release);
      flash.value =
        MathUtils.smoothstep(tick, IGNITION, FLASH + 3) *
        (1 - MathUtils.smoothstep(tick, FLASH + 3, -36));
      wave.value = tick < IGNITION ? 0 : 1 + (tick - IGNITION) * 0.033;
      render();
    },
    dispose() {
      controls.dispose();
      for (const part of [star, field, sky, halo]) {
        part.geometry.dispose();
        part.material.dispose();
      }
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
