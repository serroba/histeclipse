import type { NeighbourPose } from '../../ui/starArrival';
import { neighbourhood } from './neighbourhood';
import { estimatedStars } from '../../data/starVisits';
import { heatColor, temperatureFromBV } from '../../sky/starColor';
import { lookAround, type Outlook } from './lookAround';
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
  type PerspectiveCamera,
  Points,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { NOISE } from '../../models/stellarNoise';
import { giant } from '../../models/gaiaGiant';
import type { StarPoints } from '../../data/nearbyStars';
import { element } from '../../ui/dom';
import { entryCamera, fitScene, orbitCamera, starlight, type OrbitCamera } from './camera';
import type { SystemRuler } from './ruler';
import { drawnSizes, sightOf, type Sight, type Subject } from './sight';
import type { Focus, Path, Planet, System } from './catalogue';
import { orbitPoint, paths, position } from './catalogue';

function ring(path: Path) {
  const points = [];
  for (let i = 0; i < 256; i++) {
    points.push(new Vector3(...orbitPoint(path, (i * Math.PI) / 128)));
  }
  return new LineLoop(
    new BufferGeometry().setFromPoints(points),
    new LineBasicMaterial({ color: 0x6385aa, transparent: true, opacity: 0.6 }),
  );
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
        vec3 p = normalize(localPoint);
        float cells = fbm(p * 5.0);
        float grain = fbm(p * 56.0 + cells);
        float heat = 0.96 + (cells - 0.47) * 0.95 + textureWeight * (grain - 0.47) * 0.85;
        vec3 light = tint * (0.32 + 0.78 * mu) * heat;
        gl_FragColor = vec4(light + smoothstep(1.06, 1.5, heat) * 0.28, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

function build(
  root: Group,
  system: System,
  linear: boolean,
  points: StarPoints,
  space: ReturnType<typeof neighbourhood>,
  labels: HTMLElement,
  visit: (p: Planet | 'star') => void,
) {
  dispose(root);
  labels.replaceChildren();
  const background = space.build(system);
  const estimate = estimatedStars.get(system.hip);
  // At close range show the thermal colour without the naked-eye
  // desaturation used for tiny points in the night sky.
  const colour = estimate
    ? new Color(...heatColor(temperatureFromBV(estimate.bv), 1)).convertSRGBToLinear()
    : new Color().fromArray(points.colours, system.index * 3);
  const sun = new Mesh(new SphereGeometry(1, 96, 64), photosphere(colour));
  labels.parentElement?.style.setProperty('--starlight', colour.getStyle());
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
  sun.scale.setScalar(drawnSizes(tracks).star);
  const bodies = tracks.map((track) => {
    const { planet } = track;
    const ball = world(system, planet);
    const radius = Math.min(0.047, track.inner * 0.16);
    const orbit = ring(track);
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
    return { track, ball, orbit, marker, radius, projected: new Vector3() };
  });
  return { sun, bodies, sunRadius: sun.scale.x };
}

type Built = ReturnType<typeof build>;

/** Prefer a short label just beyond the body, moving it around close conjunctions. */
function tag(marker: HTMLElement, v: Vector3, width: number, height: number, used: number[][]) {
  const { x, y } = v;
  marker.style.left = String(x) + 'px';
  marker.style.top = String(y) + 'px';
  for (let i = 0; i < 16; i++) {
    const angle = Math.atan2(y - height / 2, x - width / 2) + (i * Math.PI) / 4;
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
        used.some(([a = 0, b = 0]) => Math.hypot(a - u, b - w) < 17.5))
    )
      continue;
    marker.style.setProperty('--dx', String(dx) + 'px');
    marker.style.setProperty('--dy', String(dy) + 'px');
    used.push([u, w]);
    break;
  }
}

function markPlanets({ bodies }: Built, camera: PerspectiveCamera, labels: HTMLElement) {
  const width = labels.clientWidth,
    height = labels.clientHeight;
  const used = [[width / 2, height / 2]];
  // Reserve every planet's centre before choosing where to put the first letter.
  for (const { ball, marker, projected } of bodies) {
    projected.copy(ball.position).project(camera);
    marker.hidden = projected.z > 1 || projected.z < -1;
    if (marker.hidden) continue;
    projected.x = ((1 + projected.x) * width) / 2;
    projected.y = ((1 - projected.y) * height) / 2;
    used.push([projected.x, projected.y]);
  }
  for (const { ball, radius, marker, projected } of bodies) {
    // Leave at least a fifth of the centre distance clear in the orbital plane.
    let size = radius;
    for (const other of bodies) {
      if (ball !== other.ball)
        size = Math.min(size, 0.4 * ball.position.distanceTo(other.ball.position));
    }
    ball.scale.setScalar(size);
    if (marker.hidden === false) tag(marker, projected, width, height, used);
  }
}

function place(
  model: Built,
  focus: Focus,
  jd: number,
  camera: PerspectiveCamera,
  light: DirectionalLight,
  labels: HTMLElement,
  wide: boolean,
) {
  labels.hidden = focus !== null || wide;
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
    }
  }
  if (focus === null && !wide) markPlanets(model, camera, labels);
  model.sun.visible = focus === null || focus === 'star';
  model.sun.scale.setScalar(focus === 'star' ? 1 : model.sunRadius);
  if (focus === null) light.position.set(2, 4, 3);
}

export interface SceneView {
  departure(): NeighbourPose | undefined;
  show(subject: Subject): void;
  look(view: Outlook): void;
  draw(jd: number): void;
  /** Go to a distance, in the scene's units. */
  readonly go: OrbitCamera['go'];
  dispose(): void;
}

function surroundings(
  host: HTMLElement,
  points: StarPoints,
  names: ReadonlyMap<number, string>,
  back: () => void,
) {
  const dolly = entryCamera(host);
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  const canvas = renderer.domElement;
  const labels = element('div', { class: 'exo-labels' });
  host.append(canvas, labels);
  const orbit = orbitCamera(canvas, back);
  const { camera } = orbit;
  const space = neighbourhood(host, points, names, (d) => {
    orbit.go(d, 'glide');
  });
  const scene = new Scene(),
    root = new Group(),
    light = new DirectionalLight(0xfff4e5, 2.4);
  scene.add(root, light, new AmbientLight(0xb8c9ee, 0.68));
  function paint(model: Built, focus: Focus, jd: number, eye: PerspectiveCamera, distance: number) {
    const wide = space.update(eye, distance);
    place(model, focus, jd, eye, light, labels, wide);
    if (wide)
      model.sun.scale.setScalar(
        Math.max(model.sun.scale.x, (distance * 6) / Math.max(1, host.clientHeight)),
      );
    space.label(eye, starlight(host, eye, model.sun.visible ? model.sun.scale.x : 0));
    renderer.render(scene, eye);
  }
  function release() {
    orbit.dispose();
    dispose(root);
    renderer.dispose();
    renderer.forceContextLoss();
    host.replaceChildren();
  }
  return { dolly, renderer, labels, orbit, camera, space, root, paint, release };
}

export function createScene(
  host: HTMLElement,
  points: StarPoints,
  ruler: Pick<SystemRuler, 'measure' | 'say'>,
  visit: (p: Planet | 'star') => void,
  back: () => void,
  names: ReadonlyMap<number, string>,
): SceneView {
  const { dolly, renderer, labels, orbit, camera, space, root, paint, release } = surroundings(
    host,
    points,
    names,
    () => {
      if (subject?.outside === 'Constellation') back();
    },
  );
  let model: Built | undefined;
  let subject: Subject | undefined;
  let closeSky: (() => void) | undefined;
  let lastJD = NaN;
  const drawnFrom = new Vector3();
  function measured(now: Subject): Sight {
    const sight = sightOf(now, camera.aspect);
    space.measure(sight);
    ruler.measure(sight);
    return sight;
  }
  function fit() {
    lastJD = NaN;
    fitScene(host, camera, renderer);
    if (subject) orbit.refit(measured(subject));
  }
  const observer = new ResizeObserver(fit);
  observer.observe(host);
  fit();
  return {
    look(view) {
      closeSky?.();
      closeSky = lookAround(host, renderer, points, view);
    },
    show(next) {
      closeSky?.();
      closeSky = undefined;
      const { system, linear, focus } = next;
      if (!model || system !== subject?.system || linear !== subject.linear)
        model = build(root, system, linear, points, space, labels, visit);
      const resume =
        system === subject?.system && focus === subject.focus && linear === subject.linear;
      subject = next;
      lastJD = NaN;
      host.classList.toggle('exo-stellar', focus === 'star');
      if (resume) orbit.refit(measured(next));
      else {
        const origin = new Vector3().fromArray(points.positions, 3 * system.index);
        orbit.stand(measured(next), focus !== null, Math.atan2(origin.y, origin.x));
      }
    },
    draw(jd) {
      const distance = orbit.step();
      if (orbit.gone()) {
        back();
        return;
      }
      ruler.say(distance);
      if (!model || !subject) return;
      if (lastJD === jd && !dolly.active() && drawnFrom.equals(camera.position)) return;
      lastJD = jd;
      const eye = dolly.view(camera, subject.focus === 'star' ? 1 : model.sunRadius);
      drawnFrom.copy(eye.position);
      paint(model, subject.focus, jd, eye, distance);
    },
    departure: () => (closeSky ? undefined : space.departure(camera)),
    go: orbit.go,
    dispose() {
      closeSky?.();
      observer.disconnect();
      release();
    },
  };
}
