/**
 * Nearby galaxies in 3D (#2038): the Whirlpool and the Sombrero built, in the browser, from the
 * Hubble pictures already shown, by the recipes their radiative-transfer models use, scaled to
 * this site's distances. The large-scale profiles follow the papers; `bodyModels.ts` says how each
 * part is known.
 *
 * - The Whirlpool (M51), as Nersesian et al. (2020) model it: its picture turned face on by its
 *   tilt, its layers as thick as the ratio of length to thickness of edge-on discs makes them
 *   (De Geyter et al. 2014), its bulge a flattened Sérsic profile. NGC 5195 is its own body,
 *   fitted to its own light and set behind, with the Whirlpool's dust in front of it.
 * - The Sombrero (M104): its stars fitted to its picture as flattened Gaussians (Cappellari 2002)
 *   away from its dust band, and its dust as De Looze et al. (2012) model it, rings 20 parsecs
 *   thick, as deep as its band is dark.
 *
 * Pure: no DOM.
 */

import {
  sersicGaussians,
  skyLight,
  widths,
  type Gaussian,
  type Triple,
  nth,
} from '../../closeUp/gaussians';
import { discFromPicture } from '../../closeUp/discLight';
import {
  MLY_PER_KPC,
  brightestNear,
  discFrame,
  unit,
  type Picture,
  type PicturePlace,
} from '../../closeUp/pictureSpace';
import {
  dustDepthFor,
  planeCrossing,
  ringDust,
  roundFromPicture,
  skyView,
} from '../../closeUp/roundLight';
import { readMap, type BodyVolume, type FaceMap, type Profile } from '../../closeUp/volume';

import { whirlpoolDepth } from './whirlpoolDepth';

const DEG = Math.PI / 180;

/** Where a galaxy is, as its catalogue gives it. */
export interface GalaxyPlace {
  readonly ra: number;
  readonly dec: number;
  readonly distanceMly: number;
  readonly positionAngle: number | null;
}

/** A body's light, `steps` of it at a time, to let the page draw between. */
export type Pause = () => Promise<void>;

/** Where a sky place is, that far off. */
export function towards(ra: number, dec: number, distanceMly: number): Triple {
  return [
    distanceMly * Math.cos(dec * DEG) * Math.cos(ra * DEG),
    distanceMly * Math.cos(dec * DEG) * Math.sin(ra * DEG),
    distanceMly * Math.sin(dec * DEG),
  ];
}

export const exponential = (height: number): Profile => ({ kind: 'exponential', height });

/** Megaparsecs, from millions of light-years. */
const megaparsecs = (mly: number) => mly / (MLY_PER_KPC * 1000);

/** The Whirlpool and NGC 5195 as Nersesian et al. (2020) model them, at their distance. */
export const WHIRLPOOL = {
  /** The distance their sizes were worked out at, Mpc. */
  paperMpc: 7.91,
  angle: 309.1,
  tilt: 32.6,
  /** Old stars' layer, and young stars' and dust's, kpc. */
  oldHeight: 0.3908,
  youngHeight: 0.1954,
  bulge: { n: 0.995, q: 0.817, re: 0.6211 },
  companion: { ra: 202.4981, dec: 47.264645, angle: 14.3, tilt: 40.5, apartKpc: 20 },
} as const;

/** The Sombrero's dust as De Looze et al. (2012) model it: four rings (radius, width, kpc, and
 * share), and an inner disc. */
export const SOMBRERO = {
  paperMpc: 9.2,
  tilt: 84,
  rings: [
    { radius: 6.1, width: 0.48, share: 0.3 },
    { radius: 7.9, width: 0.25, share: 0.18 },
    { radius: 8.75, width: 0.18, share: 0.27 },
    { radius: 6.85, width: 1.5, share: 0.25 },
  ],
  ringMass: 7.5e6,
  inner: { length: 2, mass: 4.07e5 },
  thickness: 0.02,
} as const;

/** NGC 5195, set behind the Whirlpool by as much as the two are apart less what shows on the sky. */
function companion(picture: Picture, place: PicturePlace, whirlpool: Triple, distanceMly: number) {
  const { ra, dec, angle, tilt, apartKpc } = WHIRLPOOL.companion;
  const seen = brightestNear(place, picture, towards(ra, dec, distanceMly), 60);
  const onSky =
    Math.hypot(...seen.map((value, axis) => value - nth(whirlpool, axis))) / MLY_PER_KPC;
  const behind = Math.sqrt(Math.max(0, apartKpc ** 2 - onSky ** 2));
  const centre = unit(seen).map(
    (value) => value * (distanceMly + behind * MLY_PER_KPC),
  ) as unknown as Triple;
  const frame = discFrame(centre, angle, tilt, angle + 90);
  const round = roundFromPicture(picture, place, frame, {
    radius: 4.5,
    stride: 3,
    sigmas: widths(0.04, 5, 12),
    qs: [0.3, 0.55, 0.8, 1],
    passes: 2,
  });
  const body: BodyVolume = {
    id: 'm51-ngc5195',
    frame,
    old: null,
    young: null,
    dust: null,
    reddening: [1, 1, 1],
    layers: { old: exponential(1), young: exponential(1), dust: exponential(1) },
    round,
    box: [7, 7, 7],
    focus: 0.3,
  };
  return { body, behindKpc: behind };
}

/** Its light seen from Earth through `world`, per unit area of sky. */
function lightOf(body: BodyVolume) {
  const { tilt, offset } = skyView(body.frame);
  return (world: Triple): Triple => {
    const [along, across] = offset(world);
    return [0, 1, 2].map((c) => skyLight(body.round, tilt, along, across, c)) as unknown as Triple;
  };
}

/** The Whirlpool and NGC 5195 from the Whirlpool's picture: NGC 5195, behind, first. */
export async function whirlpool(
  picture: Picture,
  place: PicturePlace,
  galaxy: GalaxyPlace,
  pause: Pause,
): Promise<BodyVolume[]> {
  const scale = megaparsecs(galaxy.distanceMly) / WHIRLPOOL.paperMpc;
  const nucleus = brightestNear(
    place,
    picture,
    towards(galaxy.ra, galaxy.dec, galaxy.distanceMly),
    60,
  );
  const frame = discFrame(nucleus, WHIRLPOOL.angle, WHIRLPOOL.tilt, WHIRLPOOL.angle + 90);
  await pause();
  const { body: behind } = companion(picture, place, nucleus, galaxy.distanceMly);
  await pause();
  const { n, q, re } = WHIRLPOOL.bulge;
  const layers = {
    old: exponential(WHIRLPOOL.oldHeight * scale),
    young: exponential(WHIRLPOOL.youngHeight * scale),
    dust: exponential(WHIRLPOOL.youngHeight * scale),
  };
  const disc = discFromPicture(picture, place, frame, {
    size: 640,
    extent: 16,
    layers,
    smoothing: 0.4,
    bulge: sersicGaussians(n, re * scale, q),
    bulgeRadius: re * scale,
    behind: lightOf(behind),
  });
  const front: BodyVolume = {
    id: 'm51',
    frame,
    old: disc.old,
    young: disc.young,
    dust: disc.dust,
    reddening: disc.reddening,
    layers,
    round: disc.bulge,
    box: [16, 16, 3],
    focus: 0.4,
  };
  return whirlpoolDepth(picture, place, disc, front, behind, WHIRLPOOL.youngHeight * scale);
}

/** A map's values, each times `by`. */
function times(map: FaceMap, by: number): FaceMap {
  return { ...map, values: map.values.map((value) => value * by) };
}

/** The Sombrero from its picture. */
export async function sombrero(
  picture: Picture,
  place: PicturePlace,
  galaxy: GalaxyPlace,
  pause: Pause,
): Promise<BodyVolume[]> {
  const scale = megaparsecs(galaxy.distanceMly) / SOMBRERO.paperMpc;
  const nucleus = brightestNear(
    place,
    picture,
    towards(galaxy.ra, galaxy.dec, galaxy.distanceMly),
    60,
  );
  // Its dust band crosses in front of its bulge's south side: that side is nearer, north farther.
  const frame = discFrame(nucleus, galaxy.positionAngle ?? 90, SOMBRERO.tilt, 0);
  const rings = SOMBRERO.rings.map((ring) => ({
    ...ring,
    radius: ring.radius * scale,
    width: ring.width * scale,
  }));
  const inner = { ...SOMBRERO.inner, length: SOMBRERO.inner.length * scale };
  const dust = ringDust(rings, SOMBRERO.ringMass, inner, 512, 11 * scale);
  const bare: BodyVolume = {
    id: 'm104',
    frame,
    old: null,
    young: null,
    dust,
    reddening: [1, 1, 1],
    layers: {
      old: exponential(0.3),
      young: exponential(0.1),
      dust: { kind: 'slab', thickness: SOMBRERO.thickness * scale },
    },
    round: [],
    box: [16, 16, 10],
    focus: 0.5,
  };
  await pause();
  const value = [0];
  const round: Gaussian[] = roundFromPicture(picture, place, frame, {
    radius: 14,
    stride: 7,
    sigmas: widths(0.03, 12, 12),
    qs: [0.05, 0.12, 0.25, 0.45, 0.7, 1],
    // Its dust band, where it lies in front of its stars, is not their light.
    leaveOut: (_along, _across, world) => {
      const crossing = planeCrossing(frame, world);
      if (crossing === null || crossing.y > 0) return false;
      readMap(dust, crossing.x, crossing.y, value);
      return nth(value, 0) > 0.05;
    },
    passes: 1,
  });
  await pause();
  const lit = { ...bare, round };
  const depth = dustDepthFor(lit, picture, place, 4, 5);
  const green = depth[1];
  return [
    {
      ...lit,
      dust: times(dust, green),
      reddening: [depth[0] / green, 1, depth[2] / green],
    },
  ];
}
