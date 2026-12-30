/**
 * AT 2017gfo (#992). Sample the two velocity distributions once, then let
 * the cloud expand in 3D. The view recedes as the days go by. Filaments,
 * colours and stars are illustrative, the clock and light use kilonova.ts.
 */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import { createNucleus } from './nucleusScene';
import { FIRST_HOUR_MS } from './nucleosynthesis';
import { seeded } from '../../story/seeded';
import { EJECTA, glowAt, kilonovaMs, KILONOVA_MS, type Ejecta } from './kilonova';

export const CLOUD = 1.2;

/**
 * Where each point of a component starts, as its speed: the blue within 45° of either pole, the
 * red within 35° of the orbit's plane (y is the orbit's axis), each at a speed up to its own,
 * more of them slow than fast.
 */
export function ejectaPoints(part: Ejecta, count: number, random: () => number): Float32Array {
  const [fastest] = EJECTA;
  const values = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    const around = 2 * Math.PI * random();
    const toward =
      part.name === 'blue'
        ? Math.acos(1 - random() * (1 - Math.cos(Math.PI / 4))) * (random() < 0.5 ? 1 : -1)
        : Math.PI / 2 + (random() * 2 - 1) * ((35 * Math.PI) / 180);
    const reach = (CLOUD * part.speed * Math.sqrt(random())) / fastest.speed;
    const pole = toward < 0 ? Math.PI + toward : toward;
    values[3 * index] = reach * Math.sin(pole) * Math.cos(around);
    values[3 * index + 1] = reach * Math.cos(pole);
    values[3 * index + 2] = reach * Math.sin(pole) * Math.sin(around);
  }
  return values;
}

export interface KilonovaScene {
  readonly group: Group;
  /** Make it glow as it did `days` after the merger. */
  set(days: number, release?: number, inside?: number, retreat?: number): void;
  dispose(): void;
}

/** Soft patches of gas. Each patch has a position in the plume and a width.
 * Stretch its projected light along its direction of travel. */
function gasGeometry(part: Ejecta, random: () => number) {
  const geometry = new BufferGeometry();
  const corners: number[] = [];
  const triangles: number[] = [];
  const centres: number[] = [];
  const shapes: number[] = [];
  const blue = part.name === 'blue';
  const radius = (CLOUD * part.speed) / EJECTA[0].speed;
  const directions = ejectaPoints(part, blue ? 250 : 200, random);
  const axis = new Vector3();
  const record = (
    x: number,
    y: number,
    z: number,
    size: number,
    stretch: number,
    light: number,
  ) => {
    const base = centres.length / 3;
    triangles.push(base, base + 1, base + 2, base, base + 2, base + 3);
    corners.push(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0);
    for (let n = 0; n < 4; n++) {
      centres.push(x, y, z);
      shapes.push(radius * size, stretch, light);
    }
  };
  for (let i = 0; i < directions.length; i += 3) {
    axis.fromArray(directions, i);
    const strength = 0.35 + random() ** 3 * 2.5;
    const width = 0.009 + random() ** 2 * 0.05;
    const bend = blue ? (random() - 0.5) * 0.55 : 1.2 + random() * 0.45;
    for (let k = 0; k < 20; k++) {
      const s = 1 - 0.66 * random();
      const jitter = () => (random() + random() - 1) * width * s;
      const curl = bend * (1 - s);
      const x = s * (axis.x - axis.z * curl) + jitter() * radius;
      const y = s * axis.y + jitter() * radius;
      const z = s * (axis.z + axis.x * curl) + jitter() * radius;
      if (k === 0) record(x, y, z, blue ? 0.088 : 0.18, 1.45, 0.09 * strength);
      else if (k < 10) record(x, y, z, 0.018 + width * 0.4, 2.3, 0.095 * strength);
      else record(x, y, z, 0.004 + random() * 0.009, 1.8, 0.38 * strength);
    }
  }
  record(0, 0, 0, 1, 1, blue ? 0.14 : 0.55);
  record(0, 0, 0, 0.38, 1, 0.7);
  geometry.setIndex(triangles);
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(corners), 3));
  geometry.setAttribute('centre', new BufferAttribute(new Float32Array(centres), 3));
  geometry.setAttribute('shape', new BufferAttribute(new Float32Array(shapes), 3));
  return geometry;
}

function lightMaterial(blue: boolean) {
  const intensity = { value: 0 };
  const colour = { value: new Vector3() };
  const material = new ShaderMaterial({
    uniforms: { intensity, colour },
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      attribute vec3 centre;
      attribute vec3 shape;
      uniform vec3 colour;
      uniform float intensity;
      varying vec2 patchCoord;
      varying vec3 light;
      void main() {
        vec4 p = modelViewMatrix * vec4(centre,1.0);
        vec2 radial = (mat3(modelViewMatrix)*centre).xy;
        vec2 axis = length(radial) < 0.00001 ? vec2(1.,0.) : normalize(radial);
        float width = shape.x * length(modelViewMatrix[0].xyz);
        p.xy += width * (axis * position.x * shape.y + vec2(-axis.y,axis.x) * position.y);
        gl_Position = projectionMatrix * p;
        patchCoord = position.xy;
        light = colour * intensity * shape.z;
      }
    `,
    fragmentShader: `
      varying vec2 patchCoord;
      varying vec3 light;
      void main() {
        float r2 = dot(patchCoord,patchCoord);
        float falloff = max(0., 1. - r2);
        gl_FragColor = vec4(light, falloff*falloff*falloff*falloff);
      }
    `,
  });
  return {
    material,
    set(brightness: number, progress: number) {
      material.opacity = brightness ** 0.44;
      intensity.value = material.opacity * (blue ? 1.65 : 1.9);
      if (blue) colour.value.set(0.33, 0.66, 1);
      else colour.value.set(1, 0.56 - progress * 0.29, 0.18 - progress * 0.115);
    },
  };
}

/** A distant, sparse sky gives a reference when turning the view. */
function sky(random: () => number) {
  const stars = new BufferGeometry();
  const positions: number[] = [];
  const colours: number[] = [];
  const point = new Vector3();
  for (let i = 0; i < 9000; i++) {
    point.setFromSphericalCoords(60, Math.acos(2 * random() - 1), 2 * Math.PI * random());
    positions.push(point.x, point.y, point.z);
    const strength = 0.01 + 0.65 * random() ** 9;
    colours.push(strength * 0.65, strength * 0.8, strength);
  }
  stars.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  stars.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
  return new Points(
    stars,
    new PointsMaterial({ size: 1, sizeAttenuation: false, vertexColors: true }),
  );
}

export function createKilonovaScene(): KilonovaScene {
  const group = new Group();
  let plumes: ReturnType<typeof fill> | undefined;
  return {
    group,
    set(days, release = 1, inside, retreat) {
      plumes ??= fill(group);
      plumes.set(days, release, inside, retreat);
    },
    dispose() {
      plumes?.dispose();
    },
  };
}

function fill(group: Group) {
  const random = seeded(170_817);
  const clouds = EJECTA.map((part) => {
    const light = lightMaterial(part.name === 'blue');
    const cloud = new Mesh(gasGeometry(part, random), light.material);
    cloud.name = `${part.name} ejecta`;
    cloud.frustumCulled = false;
    group.add(cloud);
    return { cloud, light, name: part.name };
  });
  const middle = new Mesh(
    new SphereGeometry(0.007, 16, 12),
    new MeshBasicMaterial({ color: 0x000000 }),
  );
  middle.name = 'remnant';
  const stars = sky(random);
  stars.material.transparent = true;
  group.add(middle, stars);
  let nucleus: ReturnType<typeof createNucleus> | undefined;
  const patch = new Vector3(0.108, 0, -0.032);
  return {
    set(days: number, release: number, inside?: number, retreat = 0) {
      const depth =
        inside === undefined ? 0 : Math.min(inside, FIRST_HOUR_MS - inside, 3950) * (1 - retreat);
      const zoom = MathUtils.smoothstep(depth, 0, 3650);
      const magnification = 14 ** (zoom ** 1.55);
      const lightLeft = 1 - MathUtils.smoothstep(zoom, 0.34, 1);
      const glow = glowAt(days);
      const progress = kilonovaMs(days) / KILONOVA_MS.glow;
      // A gentle arc around the ejecta. The same clock drives expansion and
      // viewing angle so scrubbing back recovers the same view.
      group.rotation.set(
        -0.78 * release + 0.56 * progress,
        1.06 * progress,
        -0.26 * release + 0.32 * progress,
      );
      // Keep the same expanding patch on the way in and on the way out.
      // Track the same knot throughout the zoom, with no sideways slip
      // as magnification increases.
      middle.position.copy(patch).multiplyScalar(1 - zoom - magnification);
      middle.scale.setScalar(release * lightLeft);
      stars.material.opacity = release * lightLeft;
      if (inside !== undefined && depth > 0) {
        if (!nucleus) {
          nucleus = createNucleus();
          group.add(nucleus.group);
        }
        nucleus.group.visible = true;
        nucleus.group.position.copy(middle.position).addScaledVector(patch, magnification);
        nucleus.group.quaternion.copy(group.quaternion).invert();
        nucleus.group.rotateX(-0.963);
        nucleus.set(inside, depth, zoom);
      } else if (nucleus) nucleus.group.visible = false;
      for (const { cloud, light, name } of clouds) {
        cloud.visible = lightLeft > 0;
        cloud.position.copy(middle.position);
        cloud.scale.setScalar(magnification * (0.46 * release + 0.67 * progress));
        light.set(glow[name] * release * lightLeft ** 2.3, progress);
      }
    },
    dispose() {
      nucleus?.dispose();
      for (const mesh of [stars, middle, ...clouds.map((c) => c.cloud)]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
