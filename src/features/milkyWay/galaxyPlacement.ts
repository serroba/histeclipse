/**
 * Where the 3D Galaxy (`astro/galaxyModel.ts`) goes in the globe's scene, one continuous space
 * from Earth's surface out to it: each moment, the matrix that carries the model's kiloparsecs
 * (centre at the origin, the Sun on +y, the north Galactic pole on +z) to the scene's Earth
 * radii, through the Galactic axes in J2000 and the scene's own `spaceToScene`. The Sun stands
 * where it was at the moment shown, back round its orbit in deep time, so the Galaxy's centre
 * lies the right way from Earth, then and now.
 *
 * Pure: numbers only.
 */

import { J2000_TO_GALACTIC } from '../../astro/galactic';
import { ARM_PATTERN_SPEED, patternTurned } from '../../astro/galaxyModel';
import { ARMS, armRadius, R0_KPC, sunAt, Z_SUN_PC } from '../../astro/milkyWay';
import { blackHoleAt, STELLAR_BLACK_HOLES } from './galaxyBlackHoles';
import { OMEGA_CENTAURI_AT } from './omegaCentauri';

type Triple = readonly [number, number, number];

/** Kilometres in a kiloparsec. */
export const KM_PER_KPC = 3.085_677_581e16;

/** The Sun's place in the model `ma` million years ago, kpc, its height above the plane too. */
export function sunInModel(ma: number): Triple {
  const [x, y] = ma === 0 ? [0, R0_KPC] : sunAt(ma);
  return [x, y, Z_SUN_PC.value / 1000];
}

/** A model point, kpc, as J2000 kilometres from Earth: `sunKm` is the Sun's, `sun` its model place. */
export function modelToJ2000(point: Triple, sun: Triple, sunKm: Triple): Triple {
  // Galactic axes from the Sun: towards the centre (−y in the model), towards l = 90° (+x),
  // towards the north Galactic pole (+z).
  const towardsCentre = sun[1] - point[1];
  const towardsTurning = point[0] - sun[0];
  const towardsPole = point[2] - sun[2];
  // The Galactic axes are the matrix's rows, in J2000: their sum, weighted, is the direction.
  const [centre, turning, pole] = J2000_TO_GALACTIC;
  const j2000 = (axis: 0 | 1 | 2): number =>
    (towardsCentre * centre[axis] + towardsTurning * turning[axis] + towardsPole * pole[axis]) *
    KM_PER_KPC;
  return [sunKm[0] + j2000(0), sunKm[1] + j2000(1), sunKm[2] + j2000(2)];
}

/**
 * The Galaxy's matrix for the scene, column by column as three.js keeps a Matrix4: model kpc to
 * scene, `toScene` being the scene's own map from J2000 kilometres (linear, about Earth).
 */
export function placementMatrix(
  toScene: (km: Triple) => Triple,
  sun: Triple,
  sunKm: Triple,
): number[] {
  const at = (point: Triple): Triple => toScene(modelToJ2000(point, sun, sunKm));
  const origin = at([0, 0, 0]);
  const axis = (point: Triple): number[] => {
    const end = at(point);
    return [end[0] - origin[0], end[1] - origin[1], end[2] - origin[2], 0];
  };
  return [...axis([1, 0, 0]), ...axis([0, 1, 0]), ...axis([0, 0, 1]), ...origin, 1];
}

/** Scene radii from Earth where the Galaxy starts to show: about 7 light-years. */
const SHOWS_FROM = 1e10;
/** And where it is fully shown: about 700 light-years, out among the stars. */
const SHOWN_BY = 1e12;

/** How much of the Galaxy to show with the camera `distance` Earth radii from Earth: 0 to 1. */
export function galaxyShown(distance: number): number {
  if (distance <= SHOWS_FROM) return 0;
  if (distance >= SHOWN_BY) return 1;
  return Math.log(distance / SHOWS_FROM) / Math.log(SHOWN_BY / SHOWS_FROM);
}

/** A name in the Galaxy: its key, its words, and where it is in the model, kpc. */
export interface GalaxyName {
  readonly key: string;
  readonly name: string;
  readonly at: Triple;
}

/**
 * What the Galaxy names `ma` million years ago: the Sun where it was, the centre, the black holes
 * stars left and the disputed one in Omega Centauri (today only), and each arm
 * at the outer end of what the parallaxes trace, turned with the arms' pattern; the arms only
 * while their pattern is shown (`patternsShown`).
 */
export function galaxyNames(ma: number, armsShown: boolean): GalaxyName[] {
  const turn = patternTurned(ARM_PATTERN_SPEED, ma);
  const arms = armsShown
    ? ARMS.map((arm) => {
        const beta = (arm.beta[1] * Math.PI) / 180 - turn;
        const r = armRadius(arm, arm.beta[1]);
        return {
          key: arm.id,
          name: arm.name,
          at: [r * Math.sin(beta), r * Math.cos(beta), 0] as Triple,
        };
      })
    : [];
  // The black holes stand where they are from the Sun today, so only today.
  const holes =
    ma === 0
      ? [...STELLAR_BLACK_HOLES, OMEGA_CENTAURI_AT].map((hole) => ({
          key: hole.key,
          name: hole.name,
          at: blackHoleAt(hole, sunInModel(0)),
        }))
      : [];
  return [
    { key: 'sun', name: 'Sun', at: sunInModel(ma) },
    { key: 'centre', name: 'Sagittarius A*', at: [0, 0, 0] },
    ...holes,
    ...arms,
  ];
}
