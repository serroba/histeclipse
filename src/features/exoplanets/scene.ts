import {
  AmbientLight,
  BufferGeometry,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  LineLoop,
  LineBasicMaterial,
  Mesh,
  ShaderMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { NOISE } from '../../models/stellarNoise';
import { giant } from '../../models/gaiaGiant';
import type { StarPoints } from '../../data/nearbyStars';
import { element } from '../../ui/dom';
import { paths, position, type Focus, type Path, type Planet, type System } from './catalogue';

/** Transform the simulator's nearby stars to directions seen from this host. */
function sky(points: StarPoints, index: number) {
  const origin = new Vector3().fromArray(points.positions, index * 3);
  const pos: number[] = [],
    col: number[] = [];
  const v = new Vector3();
  for (let i = 0; i < points.count; i++) {
    if (i === index) continue;
    v.fromArray(points.positions, i * 3).sub(origin);
    const apparent = (points.absolute[i] ?? 0) + 5 * Math.log10(v.length() / 32.6156);
    if (apparent > 8) continue;
    v.setLength(180);
    pos.push(v.x, v.z, -v.y);
    const light = Math.max(0.06, Math.min(1, (8 - apparent) * 0.21));
    for (let j = 0; j < 3; j++) col.push((points.colours[i * 3 + j] ?? 1) * light);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(col, 3));
  return new Points(
    geometry,
    new PointsMaterial({ size: 1.4, sizeAttenuation: false, vertexColors: true }),
  );
}

function ring(path: Path) {
  const points = [];
  const e = path.planet.ecc ?? 0;
  for (let i = 0; i < 256; i++) {
    const a = (i * Math.PI) / 128;
    points.push(
      new Vector3(Math.cos(a) - e, 0, -Math.sqrt(1 - e * e) * Math.sin(a)).multiplyScalar(
        path.size,
      ),
    );
  }
  const line = new LineLoop(
    new BufferGeometry().setFromPoints(points),
    new LineBasicMaterial({ color: 0x6385aa, transparent: true, opacity: 0.6 }),
  );
  line.rotation.y = -path.angle;
  return line;
}

function world(system: System, planet: Planet) {
  const seed = system.hip * 11 + system.planets.indexOf(planet);
  if ((planet.radius ?? 0) >= 0.65 || (planet.radius === null && (planet.mass ?? 0) >= 0.25)) {
    return giant(seed, (planet.temp ?? 0) > 300);
  }
  const surface = new SphereGeometry(1, 256, 160);
  const pos = surface.getAttribute('position');
  const colour = [];
  const blue = planet.radius === null ? (planet.mass ?? 0) > 0.025 : planet.radius > 0.21;
  const dark = new Color(blue ? 0x254e75 : 0x645349),
    pale = new Color(blue ? 0xb2e2ed : 0xdec9ac);
  const tint = new Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const tone =
      0.48 +
      0.23 * Math.sin(11 * y + seed + Math.sin(x * 8 + z * 6)) +
      0.12 * Math.sin(23 * x + 9 * z + 5 * Math.cos(14 * y)) +
      0.08 * Math.sin(41 * z + 4 * Math.sin(x * 16)) +
      0.04 * Math.sin(97 * x + 32 * y + seed);
    tint.copy(dark).lerp(pale, tone);
    colour.push(tint.r, tint.g, tint.b);
  }
  surface.setAttribute('color', new Float32BufferAttribute(colour, 3));
  return new Mesh(surface, new MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
}

function dispose(root: Group) {
  root.traverse((node) => {
    if (node instanceof Mesh || node instanceof LineLoop || node instanceof Points) {
      const part = node as Mesh;
      part.geometry.dispose();
      for (const material of [part.material].flat()) material.dispose();
    }
  });
  root.clear();
}

// Illustrative limb darkening. Use the same Hipparcos colour as the system view.
function photosphere(colour: Color) {
  return new ShaderMaterial({
    uniforms: { tint: { value: colour } },
    vertexShader: `
      varying vec3 direction;
      varying vec3 surface;
      varying vec3 localPoint;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        direction = -eye.xyz;
        surface = normalMatrix * normal;
        localPoint = normal;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform vec3 tint;
      ${NOISE}
      varying vec3 direction;
      varying vec3 surface;
      varying vec3 localPoint;
      void main() {
        float mu = max(0.0, dot(normalize(direction), normalize(surface)));
        float textureWeight = 1.0 - smoothstep(0.012, 0.04, length(fwidth(localPoint)));
        float grain = fbm(normalize(localPoint) * 56.0);
        float granules = 1.0 + textureWeight * (grain - 0.47) * 0.72;
        gl_FragColor = vec4(tint * (0.35 + 0.65 * mu) * granules, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

function build(
  root: Group,
  system: System,
  linear: boolean,
  points: StarPoints,
  labels: HTMLElement,
  visit: (p: Planet | 'star') => void,
) {
  dispose(root);
  labels.replaceChildren();
  const background = sky(points, system.index);
  const colour = new Color().fromArray(points.colours, system.index * 3);
  const sun = new Mesh(new SphereGeometry(1, 48, 32), photosphere(colour));
  const host = element('button', {
    type: 'button',
    class: 'exo-host',
    title: system.name,
    'aria-label': 'Visit star ' + system.name,
  });
  host.addEventListener('click', () => {
    visit('star');
  });
  labels.append(host);
  root.add(sun, background);
  const tracks = paths(system, linear);
  const extent = Math.max(...tracks.map((track) => track.size * (1 + (track.planet.ecc ?? 0))));
  const inner = Math.min(...tracks.map((track) => track.size * (1 - (track.planet.ecc ?? 0))));
  sun.scale.setScalar(Math.min(0.052, inner * 0.36));
  const bodies = tracks.map((track) => {
    const { planet } = track;
    const ball = world(system, planet);
    const radius = Math.min(0.024, track.size * (1 - (planet.ecc ?? 0)) * 0.16);
    ball.scale.setScalar(radius);
    const orbit = ring(track);
    orbit.visible = planet.period !== null;
    root.add(ball, orbit);
    const marker = element(
      'button',
      {
        type: 'button',
        class: 'exo-marker',
        'aria-label': 'Visit ' + planet.name,
        title: planet.name,
      },
      element('span', {}, planet.name.split(' ').at(-1) ?? planet.name),
    );
    marker.addEventListener('click', () => {
      visit(planet);
    });
    labels.append(marker);
    return { track, ball, orbit, marker, radius };
  });
  return { sun, background, bodies, extent, sunRadius: sun.scale.x };
}

type Built = ReturnType<typeof build>;

/** Prefer a short label just beyond the body, moving it around close conjunctions. */
function tag(marker: HTMLElement, v: Vector3, width: number, height: number, used: number[][]) {
  const x = ((1 + v.x) * width) / 2,
    y = ((1 - v.y) * height) / 2;
  marker.style.left = String(x) + 'px';
  marker.style.top = String(y) + 'px';
  for (let i = 0; i < 16; i++) {
    const angle = Math.atan2(-v.y, v.x) + (i * Math.PI) / 4;
    const dx = Math.cos(angle) * (i < 8 ? 18 : 34),
      dy = Math.sin(angle) * (i < 8 ? 18 : 34);
    const u = x + dx,
      w = y + dy;
    if (
      i < 15 &&
      (u < 9 ||
        w < 9 ||
        u > width - 9 ||
        w > height - 9 ||
        used.some(([a = 0, b = 0]) => Math.hypot(a - u, b - w) < 18))
    )
      continue;
    marker.style.setProperty('--dx', String(dx) + 'px');
    marker.style.setProperty('--dy', String(dy) + 'px');
    used.push([u, w]);
    break;
  }
}

function place(
  model: Built,
  focus: Focus,
  jd: number,
  camera: PerspectiveCamera,
  light: DirectionalLight,
  labels: HTMLElement,
) {
  labels.hidden = focus !== null;
  const width = labels.clientWidth,
    height = labels.clientHeight;
  const used = [[width / 2, height / 2]];
  for (const { track, ball, orbit, marker, radius } of model.bodies) {
    const active = focus === track.planet;
    ball.visible = active || focus === null;
    marker.hidden = focus !== null;
    orbit.visible = focus === null && track.planet.period !== null;
    if (!ball.visible) continue;
    const where = position(track, jd);
    ball.scale.setScalar(active ? 1 : radius);
    if (active) {
      ball.position.set(0, 0, 0);
      light.position
        .set(...where)
        .negate()
        .normalize();
    } else {
      ball.position.set(...where);
      const v = ball.position.clone().project(camera);
      marker.hidden = v.z > 1 || v.z < -1;
      tag(marker, v, width, height, used);
    }
  }
  model.sun.visible = focus === null || focus === 'star';
  model.sun.scale.setScalar(focus === 'star' ? 1 : model.sunRadius);
  if (focus === null) light.position.set(2, 4, 3);
  model.background.position.copy(camera.position);
}

export interface SceneView {
  show(system: System, focus: Focus, linear: boolean): void;
  draw(jd: number): void;
  zoom(factor: number): void;
  dispose(): void;
}

export function createScene(
  host: HTMLElement,
  points: StarPoints,
  visit: (p: Planet | 'star') => void,
  back: () => void,
): SceneView {
  const dolly = entryCamera(host);
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  const canvas = renderer.domElement;
  const labels = element('div', { class: 'exo-labels' });
  host.append(canvas, labels);
  const camera = new PerspectiveCamera(38, 1, 0.0005, 300);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  let limit = Infinity;
  let leaving = false;
  controls.maxDistance = 120;
  const scene = new Scene(),
    root = new Group(),
    light = new DirectionalLight(0xfff4e5, 2.4);
  scene.add(root, light, new AmbientLight(0xb8c9ee, 0.68));
  let model: Built | undefined;
  let current: System | undefined,
    scale = false,
    focus: Focus = null;
  let lastJD = NaN;
  controls.addEventListener('change', () => {
    lastJD = NaN;
    leaving = camera.position.length() >= limit;
  });
  function fit() {
    lastJD = NaN;
    fitScene(host, camera, renderer);
  }
  const observer = new ResizeObserver(fit);
  observer.observe(host);
  fit();
  return {
    show(system, selected, linear) {
      if (!model || system !== current || linear !== scale) {
        model = build(root, system, linear, points, labels, visit);
        current = system;
        scale = linear;
      }
      lastJD = NaN;
      focus = selected;
      host.classList.toggle('exo-stellar', selected === 'star');
      const reach = ((focus !== null ? 1 : model.extent) * 3.65) / Math.min(1, camera.aspect);
      limit = reach * 2.8;
      leaving = false;
      frameCamera(camera, focus, reach);
      controls.minDistance = focus !== null ? 1.15 : 0.003;
      controls.update();
    },
    draw(jd) {
      if (leaving) {
        leaving = false;
        back();
        return;
      }
      if (!model || (lastJD === jd && !dolly.active())) return;
      lastJD = jd;
      const eye = dolly.view(camera);
      place(model, focus, jd, eye, light, labels);
      renderer.render(scene, eye);
    },
    zoom(factor) {
      camera.position.multiplyScalar(factor);
      controls.update();
    },
    dispose() {
      observer.disconnect();
      controls.dispose();
      dispose(root);
      renderer.dispose();
      renderer.forceContextLoss();
      host.replaceChildren();
    },
  };
}

function frameCamera(camera: PerspectiveCamera, focus: Focus, reach: number) {
  if (focus === null) camera.position.set(0.25, 1, 0.65);
  else camera.position.set(0.4, 0.3, 1);
  camera.position.setLength(reach);
}

function fitScene(host: HTMLElement, camera: PerspectiveCamera, renderer: WebGLRenderer) {
  const width = Math.max(1, host.clientWidth),
    height = Math.max(1, host.clientHeight);
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

// Use a separate camera during arrival so its eased distance never triggers
// the orbit controls' zoom-out threshold. Keep the star at the same bearing.
function entryCamera(host: HTMLElement) {
  const stage = host.closest('.exo-stage');
  const travelling = new PerspectiveCamera();
  const active = () => stage?.classList.contains('arriving') === true;
  let start: number | undefined;
  return {
    active,
    view(camera: PerspectiveCamera) {
      camera.updateMatrixWorld();
      if (!active()) return camera;
      if (stage?.classList.contains('approaching') === false) start ??= performance.now();
      const t = start === undefined ? 0 : Math.min(1, (performance.now() - start) / 900);
      travelling.copy(camera);
      travelling.position.multiplyScalar(1 + 8 * (1 - t) ** 3);
      travelling.updateMatrixWorld();
      return travelling;
    },
  };
}
