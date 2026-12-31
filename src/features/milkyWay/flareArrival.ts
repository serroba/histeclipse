import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  LineBasicMaterial,
  LineSegments,
  type Material,
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import type { LayerHost } from '../../globe/layerHost';
import { MOON_RADIUS_EARTH_RADII as R } from '../../globe/spaceFrame';
import { element } from '../../ui/dom';
import { modelToJ2000, sunInModel } from './galaxyPlacement';
import { MAGNETAR } from './flareGalaxy';
import { DIRECT, LOCAL, MOON, secondsAt } from '../../state/flareClock';

const AIR = 1.045;
const source = modelToJ2000(MAGNETAR, sunInModel(0), [0, 0, 0]);
const forward = new Vector3(0, 0, 1);
const blue = 'vec3(.15,.83,1.)';
const gold = 'vec3(1.,.62,.16)';

// Keep the wave and the illuminated surfaces in the same depth buffer as
// Earth and the Moon. The globe supplies their maps, spin, lighting and orbits.
function light(fragment: string) {
  const uniforms = {
    travel: { value: new Vector3() },
    moon: { value: new Vector3() },
    size: { value: 1 },
    strength: { value: 1 },
  };
  return Object.assign(
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      uniforms,
      vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 p, n;
      void main(){
        p = (modelMatrix * vec4(position,1.)).xyz;
        n = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        #include <logdepthbuf_vertex>
      }`,
      fragmentShader: `
      #include <logdepthbuf_pars_fragment>
      varying vec3 p, n;
      uniform vec3 travel, moon;
      uniform float size, strength;
      void main(){
        #include <logdepthbuf_fragment>
        vec3 normalAt = normalize(n);
        float edge = 1. - abs(dot(normalAt,normalize(cameraPosition - p)));
        ${fragment}
      }`,
    }),
    { uniforms },
  );
}

// A section of the distant spherical shell is locally planar. Cut the
// shadows of the solid bodies out of it as it passes each one.
const FRONT = `
  vec3 m = p - moon;
  if (dot(p, travel)>0. && length(cross(p,travel))<1.) discard;
  if (dot(m, travel)>0. && length(cross(m,travel))<${String(R)}) discard;
  float r = length(cross(p-moon*.5,travel));
  float phase = 6.283*log(1.+r)*5.;
  float bands = pow(.5+.5*cos(phase),9.)*(1.-smoothstep(.4,2.,fwidth(phase)));
  float fade = 1.-smoothstep(30.,100.,r);
  float nearBody = min(length(p), length(m)/${String(R)});
  float focus = exp(-nearBody*.36);
  gl_FragColor = vec4(${blue}, (.052+.09*bands+.22*focus+.22*pow(edge,6.))*fade*strength);
`;
const SHELL = `
  if(dot(normalAt,travel)>.0) discard;
  gl_FragColor = vec4(${gold},(.028+.45*pow(edge,3.)+.56*pow(edge,15.))*strength);
`;
const LIT = `
  float facing = -dot(normalAt, travel);
  if (facing < 0. || 1.-facing>size) discard;
  float rim = pow(edge,2.);
  float contact = exp(-abs(1.-facing-size)*18.);
  gl_FragColor = vec4(${blue}, (.14+.85*rim+.7*contact)*strength);
`;
const GLOW = `
  float r = length(p-moon)/size;
  gl_FragColor = vec4(mix(${blue},${gold},step(0.,strength)),
    abs(strength)*(.48*exp(-r*4.)+1.4*exp(-r*17.))*(1.-smoothstep(.65,1.,r)));
`;

/** The receiver is an illustration on the plane of first contact, above
 * the limb. The measured 2.8 s fixes the endpoints, not the intermediate split. */
interface Passage {
  target: Vector3;
  hit: Vector3;
  receiver: Vector3;
  depth: number;
  returnPoint: Vector3;
  back: number;
  progress: number;
}

export function passage(moon: Vector3, travel: Vector3, tick: number): Passage {
  const hit = moon.clone().addScaledVector(travel, -R);
  const up = new Vector3(0, 1, 0);
  up.addScaledVector(travel, -up.dot(travel)).normalize();
  const receiver = up.multiplyScalar(1.53).addScaledVector(travel, -AIR);
  const seconds = secondsAt(Math.max(LOCAL, tick));
  const leg = seconds / secondsAt(MOON);
  const back = Math.max(0, leg - 1);
  const depth = -AIR + leg * (hit.dot(travel) + AIR);
  const progress = Math.max(0, 1 - Math.abs(1 - leg));
  // Pull back between encounters and close in on each contact. Follow
  // the slice of the front that reaches the next body.
  const target = moon.clone().multiplyScalar(progress);
  if (leg < 0) target.addScaledVector(travel, (depth + AIR) * 0.5);
  if (back > 0) target.addScaledVector(receiver, back * 0.5);
  const returnPoint = hit.clone().lerp(receiver, back);
  return { target, hit, receiver, depth, returnPoint, back, progress };
}

/** A small model of the detector and its two solar arrays. */
function spacecraft() {
  const instrument = new Group();
  const box = (w: number, h: number, d: number, colour: number, x = 0) => {
    const part = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: colour }));
    part.position.x = x;
    instrument.add(part);
  };
  box(0.105, 0.14, 0.09, 0xffce77);
  box(0.55, 0.012, 0.02, 0xd8edff);
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 4; j++) box(0.045, 0.088, 0.022, 0x548ee4, sign * (0.105 + j * 0.052));
  }
  return instrument;
}

type Host = LayerHost<'holdPoint'>;

// A few parallel trails along the direction of travel make the plane legible
// even from the side. Keep the rays outside the shadow of each body.
function rays() {
  const positions: number[] = [];
  const colors: number[] = [];
  for (let i = 0; i < 80; i++) {
    const r = 1.07 + (i / 80) * 4;
    const angle = i * 2.39996;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    positions.push(x, y, 0, x, y, -(0.4 + (i % 9) * 0.21));
    colors.push(0.17, 0.78, 1, 0, 0, 0);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return new LineSegments(
    geometry,
    new LineBasicMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexColors: true,
    }),
  );
}

function sweep(
  lines: ReturnType<typeof rays>,
  plane: Mesh,
  center: Vector3,
  radius: number,
  direction: Vector3,
) {
  const offset = plane.position.dot(direction) - center.dot(direction);
  lines.position.copy(center).addScaledVector(direction, offset);
  lines.scale.setScalar(radius);
  lines.quaternion.copy(plane.quaternion);
  lines.material.opacity = 0.32 * (1 - MathUtils.smoothstep(Math.abs(offset) / radius, 2, 10));
  lines.visible = lines.material.opacity > 0;
}

function lights(host: Host) {
  const group = new Group();
  group.name = 'flare-arrival';
  const plane = new Mesh(new PlaneGeometry(230, 230), light(FRONT));
  const echo = new Mesh(new SphereGeometry(1, 96, 56), light(SHELL));
  const air = new Mesh(new SphereGeometry(AIR, 128, 64), light(LIT));
  const regolith = new Mesh(new SphereGeometry(R * 1.012, 96, 48), light(LIT));
  const beacon = new Mesh(new PlaneGeometry(2, 2), light(GLOW));
  const signal = new Mesh(
    new SphereGeometry(1, 24, 16),
    new MeshBasicMaterial({ color: 0xfff5cf }),
  );
  plane.name = 'incoming-front';
  air.name = 'ionosphere';
  regolith.name = 'lunar-surface';
  echo.name = 'lunar-echo';
  const craft = spacecraft();
  craft.name = 'INTEGRAL';
  const earthRays = rays();
  const moonRays = rays();
  group.add(earthRays, moonRays);
  group.add(plane, echo, air, regolith, craft, signal, beacon);
  host.scene.add(group);
  return { group, plane, echo, air, regolith, craft, signal, beacon, earthRays, moonRays };
}

type Lights = ReturnType<typeof lights>;

function captions(host: Host, { craft, signal }: Lights) {
  const earth = new Vector3();
  const point = new Vector3();
  const caption = (text: string) => element('span', {}, text);
  const earthLabel = caption('Earth');
  const moonLabel = caption('Moon');
  const detector = caption('INTEGRAL');
  const wave = caption('Gamma rays');
  const labels = element(
    'div',
    { class: 'flare-arrival', 'aria-hidden': 'true' },
    earthLabel,
    moonLabel,
    detector,
    wave,
  );
  host.container.append(labels);
  host.container.dispatchEvent(new Event('science-resize', { bubbles: true }));
  function place(node: HTMLElement, at: Vector3, radius: number, above = false) {
    const { camera, container } = host;
    const w = container.clientWidth / 2;
    const h = container.clientHeight / 2;
    point.copy(at).applyMatrix4(camera.matrixWorldInverse);
    node.hidden = point.z >= 0;
    if (node.hidden) return;
    const dy = (h * camera.projectionMatrix.elements[5] * radius) / -point.z;
    point.applyMatrix4(camera.projectionMatrix);
    const x = (1 + point.x) * w;
    const y = (1 - point.y) * h + (above ? -1 : 1) * (dy + 16);
    node.hidden = x < 34 || x > 2 * w - 50 || y < 22 || y > 2 * h - 22;
    node.style.transform =
      'translate(' + String(x) + 'px,' + String(y) + 'px) translate(-50%,-50%)';
  }
  return {
    labels,
    draw(tick: number, moon: Vector3) {
      const front = signal.position;
      const returning = tick >= MOON;
      if (labels.classList.contains('returning') !== returning) {
        labels.classList.toggle('returning', returning);
        wave.textContent = returning ? 'Lunar echo' : 'Gamma rays';
      }
      place(earthLabel, earth, AIR);
      place(moonLabel, moon, R);
      place(detector, craft.position, 0.1, true);
      place(wave, front, signal.scale.x, true);
      if (front.distanceTo(craft.position) < 0.8 || front.distanceTo(moon) < 0.5)
        wave.hidden = true;
    },
  };
}

function illuminate(objects: Lights, moon: Vector3, direction: Vector3, tick: number) {
  const { plane, echo, air, regolith, craft, signal, beacon } = objects;
  const front = signal.position;
  const { target, hit, receiver, depth, returnPoint, back, progress } = passage(
    moon,
    direction,
    tick,
  );
  for (const mesh of [plane, echo, air, regolith]) {
    mesh.material.uniforms.travel.value = direction;
  }
  plane.material.uniforms.moon.value = moon;
  plane.position.copy(direction).multiplyScalar(depth);
  plane.quaternion.setFromUnitVectors(forward, direction);
  plane.visible = depth < hit.dot(direction) + 10;
  sweep(objects.earthRays, plane, air.position, 1, direction);
  sweep(objects.moonRays, plane, moon, R, direction);
  air.visible = tick >= DIRECT;
  air.material.uniforms.size.value = (depth + AIR) / AIR + 0.018;
  air.material.uniforms.strength.value = 1 - 0.43 * MathUtils.smoothstep(depth, 0, 6);
  regolith.position.copy(moon);
  regolith.visible = tick >= MOON;
  regolith.material.uniforms.size.value = (depth - hit.dot(direction)) / R + 0.025;
  echo.visible = back > 0;
  echo.position.copy(hit);
  echo.scale.setScalar(back * hit.distanceTo(receiver));
  craft.position.copy(receiver);
  craft.quaternion.setFromUnitVectors(
    forward,
    direction
      .clone()
      .cross(new Vector3(0, 1, 0))
      .normalize(),
  );
  if (tick < MOON) {
    front.copy(receiver).lerp(hit, Math.max(0, progress));
    if (tick < DIRECT) front.addScaledVector(direction, depth + AIR);
  } else front.copy(returnPoint);
  const size = Math.min(front.length(), front.distanceTo(moon)) * 0.018;
  signal.scale.setScalar(Math.max(0.012, size));
  beacon.position.copy(front);
  const radius = Math.max(0.21, size * 18);
  beacon.scale.setScalar(radius);
  beacon.material.uniforms.size.value = radius;
  beacon.material.uniforms.strength.value = tick < MOON ? -1 : 1;
  beacon.material.uniforms.moon.value = front;
  return target;
}

export function flareArrival(host: Host): {
  show(tick: number): void;
  draw(tick: number): void;
  dispose(): void;
} {
  const objects = lights(host);
  const { group, beacon } = objects;
  const names = captions(host, objects);
  const moon = new Vector3();
  const direction = new Vector3();
  const toward = new Vector3();
  let last = -1;
  const held = new Vector3(Infinity, 0, 0);
  function show(tick: number) {
    const frame = host.bodyFrame('moon');
    const transform = host.spaceToScene();
    if (!frame.shown || !transform) {
      group.visible = false;
      names.labels.hidden = true;
      return;
    }
    toward
      .set(...transform(source))
      .normalize()
      .negate();
    if (group.visible && tick === last && moon.equals(frame.position) && direction.equals(toward))
      return;
    last = tick;
    direction.copy(toward);
    moon.copy(frame.position);
    group.visible = true;
    const target = illuminate(objects, moon, direction, tick);
    if (!held.equals(target)) {
      held.copy(target);
      host.holdPoint('galactic:arrival', target);
    }
    host.requestRender();
  }
  return {
    show,
    draw(tick: number) {
      show(tick);
      const { labels } = names;
      labels.hidden = !group.visible || host.camera.position.length() > 500;
      if (labels.hidden) return;
      beacon.quaternion.copy(host.camera.quaternion);
      names.draw(tick, moon);
    },
    dispose() {
      group.removeFromParent();
      group.traverse((part) => {
        if (part instanceof Mesh || part instanceof LineSegments) {
          const mesh = part as
            Mesh<BufferGeometry, Material> | LineSegments<BufferGeometry, Material>;
          mesh.geometry.dispose();
          mesh.material.dispose();
        }
      });
      names.labels.remove();
      host.container.dispatchEvent(new Event('science-resize', { bubbles: true }));
      host.holdPoint('galactic:arrival', null);
    },
  };
}
