/**
 * The Moon in the sky view (#603): its disc, as large as it looks from the place, its phase,
 * turned on its own axis with its monthly nod (#1481),
 * and Earth's shadow on it in a lunar eclipse. It is placed for each moment shown.
 */

import {
  Matrix4,
  Mesh,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
} from 'three';
import { apply, type Matrix3, multiply, type Vector3 as Vec3 } from '../astro/matrix';
import { moonToJ2000 } from '../astro/moonOrientation';
import type { JulianDay } from '../time/julianDay';
import {
  angularRadius,
  illuminatedFraction,
  MOON_RADIUS_KM,
  moonSunlight,
  SUN_RADIUS_KM,
} from './bodies';
import { aberrate, apparentDirection, horizontal } from './horizon';
import {
  EARTH_SHADOW_RADIUS_KM,
  MOON_DISTANCE,
  type ProjectionUniforms,
  SUN_ANGULAR_RADIUS,
  toScene,
  unit,
} from './skyFrame';
import { MOON_FRAGMENT, MOON_VERTEX } from './skyShaders';

/** What the Moon needs from the sky around it. */
export interface SkyMoonWorld {
  readonly projection: ProjectionUniforms;
  /** The Sun's direction in the scene, shared with the sky's other materials. */
  readonly sunDirection: { readonly value: Vector3 };
  readonly textureUrl: string;
  /** Where the Moon's altitude, phase and sunlight are written, for the tests. */
  readonly dataset: DOMStringMap;
  invalidate(): void;
}

/** Where the Moon is, and what lights it, at a moment. */
export interface MoonMoment {
  /** TT Julian Day: how the Moon is turned (its axis and its libration). */
  readonly jdTT: JulianDay;
  readonly horizon: Matrix3;
  readonly sunJ2000: Vec3;
  readonly moonJ2000: Vec3 | null;
  /** The Sun and the Moon from the place, in km. */
  readonly sunHere: Vec3;
  readonly moonHere: Vec3 | null;
  /** The Sun's altitude, degrees: the Moon's earthshine fades as the sky brightens. */
  readonly sunHigh: number;
  /** Earth's velocity, for annual aberration. */
  readonly motion: Vec3;
}

/** The map's longitude 0 sits at the mesh's +Z (see the geometry below), not at +X. */
const MAP_TURN_BACK = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2);

/** A J2000 → horizon rotation, in the scene's axes (east, up, south): see `toScene`. */
function inSceneAxes(rotation: Matrix3): Matrix4 {
  const column = (index: 0 | 1 | 2): Vector3 =>
    new Vector3(...toScene([rotation[0][index], rotation[1][index], rotation[2][index]]));
  // Columns are where the frame's axes go; the frame's own axes are also put in scene order.
  return new Matrix4().makeBasis(column(0), column(2), column(1).negate());
}

export class SkyMoon {
  readonly mesh: Mesh;
  readonly #texture;
  readonly #uniforms;
  readonly #dataset: DOMStringMap;

  constructor(world: SkyMoonWorld) {
    this.#dataset = world.dataset;
    this.#texture = new TextureLoader().load(world.textureUrl, () => {
      world.invalidate();
    });
    this.#texture.colorSpace = SRGBColorSpace;
    this.#uniforms = {
      ...world.projection,
      map: { value: this.#texture },
      sunDirection: world.sunDirection,
      moonCentre: { value: new Vector3() },
      moonKm: { value: new Vector3() },
      kmPerUnit: { value: 1 },
      antiSun: { value: new Vector3() },
      umbraSlope: { value: 0 },
      penumbraSlope: { value: 0 },
      earthRadius: { value: EARTH_SHADOW_RADIUS_KM },
      sunAngularRadius: { value: SUN_ANGULAR_RADIUS },
      night: { value: 1 },
    };
    // As on the globe: turn the map's longitude 0 (at +X) to +Z, which lookAt() aims at us.
    const geometry = new SphereGeometry(1, 96, 48);
    geometry.rotateY(-Math.PI / 2);
    this.mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        uniforms: this.#uniforms,
        vertexShader: MOON_VERTEX,
        fragmentShader: MOON_FRAGMENT,
        depthTest: false,
        depthWrite: false,
        // Drawn after the Sun and its glow, which it covers in an eclipse.
        transparent: true,
      }),
    );
    this.mesh.renderOrder = 3.5;
    this.mesh.visible = false;
  }

  /**
   * Turn the Moon as it is (#1481): its axis leans up to 25° from the sky's north, and it nods
   * up to 8° as it goes round (its libration). Beyond ten thousand years, where the theory of
   * its turning gives out, the near side's middle faces us with north toward the pole.
   *
   * Refraction and aberration move where the disc is drawn, `seen`, not which side of the Moon
   * faces us: the surface is carried from the true direction, `towards`, to it with the disc.
   */
  #turn(horizon: Matrix3, jdTT: JulianDay, towards: Vec3, seen: Vec3): void {
    const moon = this.mesh;
    const turn = moonToJ2000(jdTT);
    if (turn === null) {
      moon.up.set(...toScene(apply(horizon, [0, 0, 1])));
      moon.lookAt(0, 0, 0);
      return;
    }
    const carried = new Quaternion().setFromUnitVectors(
      new Vector3(...toScene(unit(towards))),
      new Vector3(...toScene(unit(seen))),
    );
    moon.quaternion
      .setFromRotationMatrix(inSceneAxes(multiply(horizon, turn)))
      .premultiply(carried)
      .multiply(MAP_TURN_BACK);
  }

  /** How far the Moon's disc reaches from its centre, in degrees on the sky. */
  get angularRadius(): number {
    return (Math.atan(this.mesh.scale.x / MOON_DISTANCE) * 180) / Math.PI;
  }

  /** Place the Moon for a moment, or hide it when there is none or it is below the horizon. */
  place(moment: MoonMoment): void {
    const { jdTT, horizon, sunJ2000, moonJ2000, sunHere, moonHere, sunHigh, motion } = moment;
    const moon = this.mesh;
    if (moonJ2000 === null || moonHere === null) {
      moon.visible = false;
      return;
    }
    const seen = apparentDirection(horizon, aberrate(moonHere, motion));
    const high = horizontal(seen).altitude;
    moon.visible = high > -1;
    const [mx, my, mz] = toScene(seen);
    const radius = MOON_DISTANCE * Math.tan(angularRadius(MOON_RADIUS_KM, moonHere));
    moon.position.set(mx, my, mz).multiplyScalar(MOON_DISTANCE);
    moon.scale.setScalar(radius);
    this.#turn(horizon, jdTT, apply(horizon, moonHere), seen);

    // Earth's shadow, in the scene's axes but in km: the horizon frame is a turn of J2000.
    const inScene = (vector: Vec3): Vector3 => new Vector3(...toScene(apply(horizon, vector)));
    const sunDistance = Math.hypot(...sunJ2000);
    const uniforms = this.#uniforms;
    uniforms.moonCentre.value.copy(moon.position);
    uniforms.moonKm.value.copy(inScene(moonJ2000));
    uniforms.kmPerUnit.value = MOON_RADIUS_KM / radius;
    uniforms.antiSun.value.copy(inScene(unit(sunJ2000))).negate();
    uniforms.umbraSlope.value = (SUN_RADIUS_KM - EARTH_SHADOW_RADIUS_KM) / sunDistance;
    uniforms.penumbraSlope.value = (SUN_RADIUS_KM + EARTH_SHADOW_RADIUS_KM) / sunDistance;
    uniforms.night.value = 1 - Math.min(1, Math.max(0, (sunHigh + 12) / 12));

    this.#dataset['moonAltitude'] = high.toFixed(2);
    this.#dataset['moonPhase'] = illuminatedFraction(moonHere, sunHere).toFixed(3);
    this.#dataset['moonSunlight'] = moonSunlight(moonJ2000, sunJ2000).toFixed(3);
  }
}
