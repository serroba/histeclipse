/** A schematic nucleus in the red ejecta. All positions, even the drifting
 * neutrons and the decay products, are functions of the scrubber time. */
import {
  AdditiveBlending,
  Color,
  Group,
  InstancedMesh,
  MathUtils,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import { createPlasma } from './plasma';
import { seeded } from '../../story/seeded';
import { CAPTURES, PATHS, tracking } from './nucleosynthesis';

const smooth = MathUtils.smoothstep;
const BLUE = new Color(0x429aff);
const CORAL = new Color(0xff7844);
const WHITE = new Color(0xe3fcff);
const GOLD = new Color(0xffdb72);
const RADIUS = 0.103;

// Three packed shells for visibility. This is a diagram of the counts,
// not a model of positions within a quantum state.
function shell(count: number, radius: number) {
  return Array.from({ length: count }, (_, i) => {
    const phi = Math.acos(1 - (2 * i + 1) / count);
    return new Vector3().setFromSphericalCoords(radius, phi, i * 2.399963);
  });
}

function sites(mass: number) {
  if (mass === 197)
    return {
      core: [
        new Vector3(),
        ...shell(12, 0.19),
        ...shell(36, 0.36),
        ...shell(60, 0.53),
        ...shell(88, 0.7),
      ],
      arrivals: [],
    };
  if (mass === 88)
    return { core: [...shell(4, 0.12), ...shell(24, 0.31), ...shell(60, 0.5)], arrivals: [] };
  const core = [...shell(4, 0.12), ...shell(20, 0.296), ...shell(54, 0.484)];
  // Reserve three visible surface positions for the incoming neutrons.
  const arrivals = [
    new Vector3(-0.92, 0.38, 0.45),
    new Vector3(0.65, -0.79, 0.48),
    new Vector3(0.6, 0.65, 0.66),
  ].map((direction) => {
    const target = core.reduce((a, b) => (a.dot(direction) > b.dot(direction) ? a : b));
    core.splice(core.indexOf(target), 1);
    return target;
  });
  return { core, arrivals };
}

/** Instanced spheres with a soft rim and one shared set of camera-facing
 * halos for the surrounding gas, captures and escaping particles. */
function particles() {
  const spheres = new InstancedMesh(
    new SphereGeometry(1, 18, 12),
    new ShaderMaterial({
      vertexShader: `
      varying vec3 tint, n;
      void main(){
        tint = instanceColor;
        n = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 tint, n;
      void main(){
        vec3 v = normalize(n);
        vec3 light = normalize(vec3(-.48,.79,.58));
        float diffuse = max(0., dot(v,light));
        float rim = pow(1. - clamp(v.z,0.,1.), 2.5);
        float glint = pow(max(0., dot(v,normalize(light+vec3(0.,0.,1.)))), 24.);
        vec3 rgb = tint * (.12 + 1.28 * diffuse + 2.8 * rim);
        // Amber light from the surrounding gas catches the unlit edge.
        rgb += vec3(.55,.14,.025) * max(0., -dot(v,light)) * sqrt(rim);
        gl_FragColor = vec4(rgb + vec3(.8,.9,1.) * (glint*.85 + rim*.23), 1.);
        #include <colorspace_fragment>
      }`,
    }),
    384,
  );
  const mist = new InstancedMesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: `
      varying vec2 patchCoord;
      varying vec3 tint;
      void main() {
        tint = instanceColor;
        patchCoord = position.xy;
        vec4 p = modelViewMatrix * instanceMatrix[3];
        p.xy += position.xy * length(modelViewMatrix[0].xyz) * instanceMatrix[0].x;
        gl_Position = projectionMatrix * p;
      }`,
      fragmentShader: `
      varying vec2 patchCoord;
      varying vec3 tint;
      void main() {
        float f = max(0., 1. - dot(patchCoord,patchCoord));
        gl_FragColor = vec4(tint, f*f*f*f);
      }`,
    }),
    384,
  );
  const centre = new Vector3();
  const stamp = new Object3D();
  let scale = 1;
  let brightness = 1;
  const tint = new Color();
  for (const mesh of [spheres, mist]) mesh.frustumCulled = false;
  function draw(mesh: InstancedMesh, at: Vector3, radius: number, color: Color, power = 1) {
    stamp.position.copy(centre).addScaledVector(at, scale);
    stamp.scale.setScalar(radius * scale);
    stamp.updateMatrix();
    mesh.setMatrixAt(mesh.count, stamp.matrix);
    mesh.setColorAt(mesh.count++, tint.copy(color).multiplyScalar(power * brightness));
  }
  return {
    spheres,
    mist,
    draw,
    centre,
    frame(size: number, strength: number) {
      scale = size;
      brightness = strength;
    },
  };
}

type Brush = ReturnType<typeof particles>;

// A little depth between the widening filaments and the seed nucleus.
function stream() {
  const random = seeded(7817);
  return Array.from({ length: 130 }, () => ({
    start: new Vector3().setFromSphericalCoords(
      0.8 + 2.7 * random(),
      Math.acos(2 * random() - 1),
      2 * Math.PI * random(),
    ),
    speed: random() - 0.5,
    width: 0.012 + random() ** 4 * 0.17,
  }));
}

const UP = new Vector3(0, 1, 0);
const ORIGIN = new Vector3();
const ELECTRON = new Vector3(-1.7, 1.16, 0.5);
const ANTINEUTRINO = new Vector3(1.4, -0.82, 1);

function decay(brush: Brush, site: Vector3, dt: number) {
  const { draw, mist, spheres } = brush;

  const strength = smooth(dt, -1700, -400) * (1 - smooth(dt, 0, 1600));
  if (!strength) return;
  draw(mist, site, 0.52, dt < 0 ? BLUE : GOLD, strength);
  draw(mist, site, 0.24, WHITE, 0.65 * strength);
  if (dt < 0) return;
  const point = new Vector3();
  for (const direction of [ELECTRON, ANTINEUTRINO]) {
    const color = direction === ELECTRON ? GOLD : WHITE;
    for (let k = 0; k < 16; k++) {
      const elapsed = dt / 1400 - k * 0.014;
      if (elapsed < 0) break;
      point.copy(site).addScaledVector(direction, elapsed);
      draw(mist, point, 0.1 - k * 0.005, color, 0.9 - k * 0.055);
      if (k === 0) draw(spheres, point, 0.023, color);
    }
  }
}

function capture(brush: Brush, site: Vector3, dt: number) {
  const { draw, mist, spheres } = brush;
  const distance = Math.max(0, -dt / 1100);
  if (distance > 1.7) return;
  site.multiplyScalar(1 + distance * 2.4);
  draw(spheres, site, RADIUS, BLUE);
  const flash = 1 - smooth(Math.abs(dt), 0, 540);
  draw(mist, site, 0.38 + flash * 0.3, BLUE, 0.33 + flash);
  draw(mist, site, 0.26, WHITE, flash);
  if (dt >= 0) return;
  const tail = new Vector3();
  for (let i = 1; i <= 9; i++) {
    tail.copy(site).multiplyScalar(1 + i * 0.05);
    draw(mist, tail, 0.16 - i * 0.011, BLUE, 0.26 - i * 0.026);
  }
}

/** Keep neighbours in the same volume as the camera moves. The outgoing
 * nucleus slips behind the next one without changing its identity. */
function cluster(brush: Brush, path: (typeof PATHS)[number], index: number) {
  const { core, arrivals } = sites(path.mass);
  const turning = core.reduce((a, b) => (a.z > b.z ? a : b));
  const others = core.filter((p) => p !== turning);
  const pos = new Vector3();
  const { spheres, mist, draw, centre } = brush;
  return (ms: number, focus: number) => {
    const offset = index - focus;
    const near = 1 - smooth(Math.abs(offset), 0, 1.18);
    const dt = ms - path.decay;
    const angle = dt * 0.000108;
    centre.set(offset * 0.94, Math.sin(offset * 1.74) * 0.37, -Math.abs(offset) * 0.92);
    brush.frame((0.25 + 0.64 * near) * (path.mass === 197 ? 0.84 : 1), 0.16 + 0.84 * near);
    draw(mist, ORIGIN, 1.48, path.mass === 197 ? GOLD : BLUE, 0.22);
    others.forEach((p, i) => {
      // 31 is coprime with all three site counts (74, 87 and 196).
      const proton = (i * 31) % others.length < path.protons;
      draw(spheres, pos.copy(p).applyAxisAngle(UP, angle), RADIUS, proton ? CORAL : BLUE);
    });
    pos.copy(turning).applyAxisAngle(UP, angle);
    draw(spheres, pos, RADIUS, dt < 0 ? BLUE : CORAL);
    decay(brush, pos, dt);
    arrivals.forEach((p, i) => {
      const at = CAPTURES[i];
      if (at !== undefined) capture(brush, pos.copy(p).applyAxisAngle(UP, angle), ms - at);
    });
  };
}

export function createNucleus(): {
  group: Group;
  set(ms: number, depth: number, zoom: number): void;
  dispose(): void;
} {
  const group = new Group();
  group.name = 'r-process';
  const brush = particles();
  const { spheres, mist, draw } = brush;
  const plasma = createPlasma();
  group.add(spheres, mist, plasma.mesh);
  const clusters = PATHS.map((path, i) => cluster(brush, path, i));
  const drift = stream();
  const pos = new Vector3();
  return {
    group,
    set(ms, depth, zoom) {
      const focus = tracking(ms);
      const approach = smooth(depth, 1050, 3950);
      const size = 0.001 + 0.999 * approach ** 2;
      group.scale.setScalar(size);
      plasma.set(ms, zoom, focus);
      spheres.count = mist.count = 0;
      brush.centre.setScalar(0);
      brush.frame(1, 1);
      draw(mist, ORIGIN, 2.5, BLUE, 0.08);
      // A warm knot in the gas resolves into the foreground nucleus.
      // The surrounding plasma passes the viewer before the nucleus fills the frame.
      draw(mist, ORIGIN, 0.25 / size, GOLD, 1.5 * zoom * (1 - approach));
      // The glow around the filament spreads past the camera. A little
      // reflected amber light still picks out the debris at full zoom.
      pos.set(-0.56, 0.2, -0.8).multiplyScalar(1 / size);
      draw(mist, pos, 1.9 / size, GOLD, zoom * (0.04 + 0.35 * (1 - approach)));
      pos.set(0.6, -0.34, -0.74).multiplyScalar(1 / size);
      draw(mist, pos, 1.82 / size, BLUE, zoom * (0.11 + 0.33 * (1 - approach)));
      for (const { start, speed, width } of drift) {
        pos.copy(start).applyAxisAngle(UP, speed * ms * 0.0002);
        pos.x -= focus * 0.38;
        pos.multiplyScalar((0.1 + 0.9 * approach) / size);
        draw(
          mist,
          pos,
          (width + 0.032) / Math.sqrt(size),
          speed < 0.34 ? GOLD : WHITE,
          zoom * (0.19 + 0.055 * pos.z * size),
        );
      }
      for (const render of clusters) render(ms, focus);
      for (const mesh of [spheres, mist]) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      plasma.dispose();
      for (const mesh of [spheres, mist]) {
        mesh.dispose();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
