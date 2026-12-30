/** All vectors in this view use Galactic axes and light-years. The camera
 * stays at the host, with Galactic north up. Positions are static at J2000. */
import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  Scene,
  ShaderMaterial,
  Vector3,
} from 'three';
import { J2000_TO_GALACTIC } from '../../astro/galactic';
import { galaxyModel, type Population } from '../../astro/galaxyModel';
import { LY_PER_KPC, R0_KPC, Z_SUN_PC } from '../../astro/milkyWay';
import type { StarPoints } from '../../data/nearbyStars';
import { valueAt } from '../../util/arrays';
import { sunMagnitude } from './passage';

const centre = new Vector3(R0_KPC * LY_PER_KPC, 0, (-Z_SUN_PC.value * LY_PER_KPC) / 1000);
const gx = new Vector3(...J2000_TO_GALACTIC[0]);
const gy = new Vector3(...J2000_TO_GALACTIC[1]);
const gz = new Vector3(...J2000_TO_GALACTIC[2]);

function galactic(points: StarPoints, index: number) {
  const v = new Vector3().fromArray(points.positions, index * 3);
  return new Vector3(v.dot(gx), v.dot(gy), v.dot(gz));
}

export interface Beacon {
  name: string;
  direction: Vector3;
  magnitude: number;
}

const hues: Record<Population, readonly number[]> = {
  thin: [0.5, 0.54, 0.8],
  thick: [0.6, 0.51, 0.46],
  young: [0.26, 0.56, 1],
  bar: [0.93, 0.65, 0.43],
  bulge: [1, 0.78, 0.57],
};

/** A soft additive disc per point. The Galaxy is a density model, not a
 * second measured star list. Only measured stars can be named or picked. */
function cloud(xyz: number[], rgb: number[], sizes: number[], opacity: number) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(xyz, 3));
  geometry.setAttribute('tint', new Float32BufferAttribute(rgb, 3));
  geometry.setAttribute('diameter', new Float32BufferAttribute(sizes, 1));
  const material = new ShaderMaterial({
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    uniforms: {
      strength: { value: opacity },
      density: { value: Math.min(2, window.devicePixelRatio) },
    },
    vertexShader: `
      attribute vec3 tint;
      attribute float diameter;
      varying vec3 colour;
      uniform float density;
      void main(){
        colour = tint;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        gl_PointSize = diameter * density;
      }`,
    fragmentShader: `
      varying vec3 colour;
      uniform float strength;
      void main(){
        vec2 p=gl_PointCoord - 0.5;
        float r = dot(p,p);
        gl_FragColor = vec4(colour, strength * (exp(-24.*r)+0.12*exp(-9.*r)));
        #include <colorspace_fragment>
      }`,
  });
  return new Points(geometry, material);
}

function milkyWay(core: Vector3) {
  const xyz: number[] = [],
    rgb: number[] = [],
    sizes: number[] = [];
  for (const { radius, azimuth, height, population } of galaxyModel().points) {
    const offset = new Vector3(-radius * Math.cos(azimuth), radius * Math.sin(azimuth), height);
    offset.multiplyScalar(LY_PER_KPC).add(core).normalize();
    xyz.push(offset.x, offset.y, offset.z);
    rgb.push(...hues[population]);
    sizes.push(population === 'young' ? 2.5 : 4.2);
  }
  return cloud(xyz, rgb, sizes, 0.032);
}

export function destinationSky(
  points: StarPoints,
  target: number,
  names: ReadonlyMap<number, string>,
): { scene: Scene; core: Vector3; sun: Vector3; beacons: Beacon[]; dispose: () => void } {
  const origin = galactic(points, target);
  const core = centre.clone().sub(origin);
  const sun = origin.clone().negate();
  const beacons: Beacon[] = [];
  const xyz: number[] = [],
    rgb: number[] = [],
    sizes: number[] = [];
  function add(v: Vector3, mag: number, colour: readonly number[]) {
    const unit = v.clone().normalize();
    xyz.push(unit.x, unit.y, unit.z);
    const intensity = Math.max(0.03, Math.min(1, (10 - mag) * 0.17));
    for (const c of colour) rgb.push(c * intensity);
    sizes.push(Math.max(2, 10 - mag));
  }
  for (let i = 0; i < points.count; i++) {
    if (i === target) continue;
    const v = galactic(points, i).sub(origin);
    const magnitude = valueAt(points.absolute, i) + 5 * Math.log10(v.length() / 32.61563777);
    if (magnitude > 10 || !Number.isFinite(magnitude)) continue;
    add(v, magnitude, [
      valueAt(points.colours, 3 * i),
      valueAt(points.colours, 3 * i + 1),
      valueAt(points.colours, 3 * i + 2),
    ]);
    const name = names.get(i);
    if (name !== undefined) beacons.push({ name, direction: v, magnitude });
  }
  const magnitude = sunMagnitude(sun.length());
  add(sun, magnitude, [1, 0.86, 0.55]);
  beacons.sort((a, b) => a.magnitude - b.magnitude);
  beacons.unshift(
    { name: 'Our Sun', direction: sun, magnitude },
    { name: 'Galactic centre', direction: core, magnitude: Infinity },
  );
  const scene = new Scene();
  const band = milkyWay(core);
  const stars = cloud(xyz, rgb, sizes, 1);
  scene.add(band, stars);
  return {
    scene,
    core,
    sun,
    beacons,
    dispose() {
      for (const node of [band, stars]) {
        node.geometry.dispose();
        node.material.dispose();
      }
    },
  };
}
