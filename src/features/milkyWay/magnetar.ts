import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  LineSegments,
  MathUtils,
  Mesh,
  PerspectiveCamera,
  type Vector3,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  DoubleSide,
} from 'three';
import type { LayerHost } from '../../globe/layerHost';
import { RADII_PER_LIGHT_YEAR } from './galaxyViews';
import { seeded } from '../../astro/galaxyModel';
import { MAGNETAR_START } from '../../state/slices/sheets';
import { DISTANCE, FLASH, IGNITION, type FlareMoment } from './flareTime';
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

// A fixed enlargement in the model, so the star recedes with the other
// stars as the reader zooms out. The travelling front uses actual distances.
const ENLARGED_RADIUS = 205 * RADII_PER_LIGHT_YEAR;

function wavefront() {
  return new Mesh(
    new SphereGeometry(1, 96, 64),
    new ShaderMaterial({
      transparent: true,
      side: DoubleSide,
      depthWrite: false,
      vertexShader: `varying vec3 n, eye;
        void main() {
          n = normalMatrix * normal;
          vec4 p = modelViewMatrix * vec4(position,1.);
          eye = -p.xyz;
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: `varying vec3 n, eye;
        void main() {
          float edge = abs(dot(normalize(n),normalize(eye)));
          float alpha = .025 + .20*exp(-4.*edge) + .82*(1.-smoothstep(.09,.22,edge));
          gl_FragColor = vec4(.27,.90,1.,alpha);
        }`,
    }),
  );
}

interface Magnetar {
  draw(at: Vector3, moment: FlareMoment): void;
  dispose(): void;
}

export function magnetar(host: Pick<LayerHost, 'camera' | 'drawOver'>): Magnetar {
  const scene = new Scene();
  const camera = new PerspectiveCamera();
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
  const shell = wavefront();
  scene.add(system, halo, shell);
  return {
    draw(at: Vector3, { tick, travelled, local }: FlareMoment) {
      // As for a spacecraft, express the globe's current orbit in the
      // model's units. The viewport, bearing and zoom come from the globe.
      camera.copy(host.camera);
      camera.layers.set(0);
      camera.position.sub(at).divideScalar(ENLARGED_RADIUS);
      camera.near = 0.1;
      camera.far = camera.position.length() + 300;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      const scale = 1 - 0.95 * MathUtils.smoothstep(tick, -68, 0);
      shell.visible = travelled > 0;
      shell.scale.setScalar(
        ((local ? 1 : travelled) * DISTANCE * RADII_PER_LIGHT_YEAR) / ENLARGED_RADIUS,
      );
      const turn = MathUtils.smoothstep(tick, MAGNETAR_START, -20);
      const release = MathUtils.smoothstep(tick, FLASH - 8, FLASH + 35);
      system.rotation.set(0.3 + turn * 0.34, turn * 0.65, -0.56);
      system.scale.setScalar(scale);
      radius.value = scale;
      twist.value = 1.36 * (1 - release);
      flash.value =
        MathUtils.smoothstep(tick, IGNITION, FLASH + 3) *
        (1 - MathUtils.smoothstep(tick, FLASH + 3, -36));
      // In the enlarged view keep the pulse within the star's own field.
      wave.value =
        tick < IGNITION ? 0 : scale * (1 + MathUtils.smoothstep(tick, IGNITION, FLASH + 12));
      host.drawOver(scene, camera);
    },
    dispose() {
      for (const part of [star, field, halo, shell]) {
        part.geometry.dispose();
        part.material.dispose();
      }
    },
  };
}
