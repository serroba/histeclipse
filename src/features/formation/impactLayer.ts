/**
 * The giant impact and the Moon gathering on the globe (#180), the canonical case: Theia coming
 * in, the flash where it strikes, the debris thrown into an arm that settles into a glowing disc
 * round Earth's equator, and the Moon gathering from it, molten, then cooling. Where each is at a
 * moment, `impactModel.ts` says; this draws it, turned so the strike faces the reader when it opens.
 *
 * The disc and the Moon turn with the time between the clock's moments, so they move while it
 * plays and stand still when it is paused; for a reader who asks for less motion, they stand
 * still. A layer on the globe's host: `globe.addLayer(impactLayer)`, given seconds since the
 * impact, or null.
 *
 * Three.js glue, covered by the Playwright suite.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  Points,
  PointsMaterial,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';

import { glowTexture } from '../../globe/glowTexture';
import type { LayerFactory } from '../../globe/layerHost';
import {
  flashAt,
  moonAt,
  pieceAt,
  pieces,
  strikeAngle,
  THEIA_RADIUS,
  theiaAt,
  type PieceMoment,
  type TheiaMoment,
} from './impactModel';
import { glowColour, moonColour } from './heatColour';
import type { Hit } from '../../deepTime/theia';
import { innerDisc } from './innerDisc';
import { impactPlayer } from './impactPlayer';
import type { ImpactRun } from './impactRun';

/** Pieces of debris drawn: fewer on a phone. */
const PIECES = 800;
const PHONE_PIECES = 300;
/** A piece's size, Earth radii. */
const PIECE_SIZE = 0.22;
/** Most pixels a simulated impact's surface is worked out at: fewer on a phone. */
const RUN_PIXELS = 1_600_000;
const PHONE_RUN_PIXELS = 700_000;
/** How far round from the reader the strike is turned: towards the limb, where the arm shows. */
const STRIKE_TURN = 0.5;

/** A round body shaded darker at its edge, as if lit from the reader's side. */
function bodyMaterial(colour: Color): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { colour: { value: colour }, opacity: { value: 1 } },
    transparent: true,
    vertexShader: `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 colour;
      uniform float opacity;
      varying vec3 vNormal;
      void main() {
        float lit = 0.35 + 0.65 * max(0.0, vNormal.z);
        gl_FragColor = vec4(colour * lit, opacity);
      }`,
  });
}

interface Drawing {
  readonly group: Group;
  readonly theia: Mesh<SphereGeometry, ShaderMaterial>;
  readonly moon: Mesh<SphereGeometry, ShaderMaterial>;
  /** The Moon's colour, its material's own. */
  readonly moonColour: Color;
  readonly moonGlow: Sprite;
  readonly flash: Sprite;
  readonly debris: Points<BufferGeometry, PointsMaterial>;
  readonly dispose: () => void;
}

function glowSprite(map: ReturnType<typeof glowTexture>): Sprite {
  return new Sprite(
    new SpriteMaterial({ map, transparent: true, depthWrite: false, blending: AdditiveBlending }),
  );
}

function makeDrawing(count: number): Drawing {
  const map = glowTexture(false);
  const group = new Group();
  group.visible = false;
  const theia = new Mesh(
    new SphereGeometry(THEIA_RADIUS, 32, 16),
    bodyMaterial(new Color(0.42, 0.27, 0.2)),
  );
  const shade = new Color();
  const moon = new Mesh(new SphereGeometry(1, 32, 16), bodyMaterial(shade));
  const moonGlow = glowSprite(map);
  const flash = glowSprite(map);
  flash.material.color.setRGB(1, 0.85, 0.6);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(count * 3), 3));
  const debris = new Points(
    geometry,
    new PointsMaterial({
      size: PIECE_SIZE,
      map,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  // Its points move every moment: no bounds to keep.
  debris.frustumCulled = false;
  group.add(theia, moon, moonGlow, flash, debris);
  return {
    group,
    theia,
    moon,
    moonColour: shade,
    moonGlow,
    flash,
    debris,
    dispose() {
      map.dispose();
      theia.geometry.dispose();
      theia.material.dispose();
      moon.geometry.dispose();
      moon.material.dispose();
      moonGlow.material.dispose();
      flash.material.dispose();
      geometry.dispose();
      debris.material.dispose();
      group.removeFromParent();
    },
  };
}

/** Place each piece of debris at `seconds`, its colour dimmed as it fades. */
function placeDebris(debris: Drawing['debris'], made: readonly (PieceMoment | null)[]): number {
  const positions = debris.geometry.getAttribute('position') as BufferAttribute;
  const colours = debris.geometry.getAttribute('color') as BufferAttribute;
  let shown = 0;
  for (let index = 0; index < positions.count; index += 1) {
    const at = made[index] ?? null;
    if (at === null) {
      // Out of sight, at the centre inside Earth.
      positions.setXYZ(index, 0, 0, 0);
      colours.setXYZ(index, 0, 0, 0);
      continue;
    }
    shown += 1;
    const [r, g, b] = glowColour(at.heat);
    positions.setXYZ(index, ...at.place);
    colours.setXYZ(index, r * at.opacity, g * at.opacity, b * at.opacity);
  }
  positions.needsUpdate = true;
  colours.needsUpdate = true;
  return shown;
}

/** What the layer is drawing, for the page to say: 'off', 'theia', 'debris' or 'moon'. */
function stage(seconds: number): string {
  if (seconds < 0) return 'theia';
  return seconds < 86_400 ? 'debris' : 'moon';
}

/** The impact at a moment: seconds since it, and the hit chosen (#1220). */
export interface ImpactMoment {
  readonly seconds: number;
  readonly hit: Hit;
  /** The impact simulated, once it has loaded: played in place of the illustration. */
  readonly run?: ImpactRun | null;
}

/** Draw Theia at `body`, or not at all. */
function placeTheia({ theia }: Drawing, body: TheiaMoment | null): void {
  theia.visible = body !== null;
  if (body === null) return;
  theia.position.set(...body.center);
  theia.scale.setScalar(body.scale);
  if (theia.material.uniforms['opacity'] !== undefined)
    theia.material.uniforms['opacity'].value = body.opacity;
}

/** Draw the strike's flash as `light` has it, or not at all. */
function placeFlash({ flash }: Drawing, light: ReturnType<typeof flashAt>): void {
  flash.visible = light !== null;
  if (light === null) return;
  flash.position.set(...light.place);
  flash.scale.setScalar(light.size);
  flash.material.opacity = light.glow;
}

/** Draw the Moon gathered so far, or not at all. */
function placeMoon(drawing: Drawing, gathered: ReturnType<typeof moonAt>): void {
  const { moon, moonGlow } = drawing;
  moon.visible = gathered !== null;
  moonGlow.visible = gathered !== null && gathered.heat > 0;
  if (gathered === null) return;
  moon.position.set(...gathered.place);
  moon.scale.setScalar(gathered.radius);
  drawing.moonColour.setRGB(...moonColour(gathered.heat));
  moonGlow.position.copy(moon.position);
  moonGlow.scale.setScalar(gathered.radius * 4);
  moonGlow.material.color.setRGB(...glowColour(gathered.heat));
  moonGlow.material.opacity = 0.6 * gathered.heat;
}

export const impactLayer: LayerFactory<ImpactMoment | null> = (host) => {
  const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const phone = window.matchMedia('(pointer: coarse)').matches;
  const made = pieces(phone ? PHONE_PIECES : PIECES);
  const drawing = makeDrawing(made.length);
  const { group, debris } = drawing;
  const player = impactPlayer(group, made.length, phone ? PHONE_RUN_PIXELS : RUN_PIXELS);
  const sheet = innerDisc(host);
  group.add(sheet.group);
  host.spinAxis.add(group);
  let played = 0;
  let last: number | null = null;
  const camera = new Vector3();

  /** Turn the scene so `hit`'s strike faces the reader, towards the limb. */
  function face(hit: Hit): void {
    host.spinAxis.updateMatrixWorld();
    camera.copy(host.camera.position);
    host.spinAxis.worldToLocal(camera);
    group.rotation.y = Math.atan2(-camera.z, camera.x) + STRIKE_TURN - strikeAngle(hit);
  }

  return {
    update(moment) {
      host.container.dataset['formationImpact'] = moment === null ? 'off' : stage(moment.seconds);
      if (moment === null) {
        group.visible = false;
        sheet.update(null);
        delete host.container.dataset['formationRun'];
        last = null;
        host.requestRender();
        return;
      }
      // Turned to the reader until it strikes, while the camera settles; then held.
      const { seconds, hit } = moment;
      if (seconds < 0 || !group.visible) face(hit);
      group.visible = true;
      // The disc turns with the time between moments, a late frame counting a fifth of a second.
      const now = performance.now();
      if (last !== null && !lessMotion.matches) played += Math.min(0.2, (now - last) / 1000);
      last = now;

      const run = player.at(moment.run ?? null, seconds, hit, played);
      host.container.dataset['formationRun'] = run.share > 0 ? 'on' : 'off';
      const drawn = run.share === 0;
      placeTheia(drawing, drawn ? theiaAt(seconds, hit) : null);
      placeFlash(drawing, drawn ? flashAt(seconds, hit) : null);
      debris.visible =
        placeDebris(
          debris,
          run.debris ?? made.map((piece) => pieceAt(piece, seconds, played, hit)),
        ) > 0;
      const gathered = drawn ? moonAt(seconds, played, hit) : null;
      sheet.update(moment, gathered?.place ?? null, 1 - run.share);
      placeMoon(drawing, gathered);
      host.requestRender();
    },
    dispose() {
      sheet.dispose();
      player.dispose();
      drawing.dispose();
    },
  };
};
