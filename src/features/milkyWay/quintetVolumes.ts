/**
 * Stephan's Quintet in 3D (#2038), from Webb's picture separated into a layer for each galaxy
 * (`scripts/stephans_quintet.py`, `data/closeUpSheets.ts`): each galaxy's light given depth on
 * its own, then set where it lies on the sky.
 *
 * Measured: where each is on the sky, and the outlines of the spirals. Not measured: how far
 * apart the galaxies of the group lie along our line of sight. Their speeds differ, but in a
 * group that says how fast each moves through it, not how far it is. `DEPTHS` is a choice within
 * what papers argue for.
 *
 * NGC 7320 is no member: it is several times nearer, so from beside the group
 * it is far behind the camera. With the group it is drawn as a flat stand-in, on our line of
 * sight only; `foreground` builds it in 3D at its own distance, for a view of its own.
 *
 * Pure: no DOM.
 */

import { discFromPicture } from '../../closeUp/discLight';
import { sersicGaussians, widths, type Triple } from '../../closeUp/gaussians';
import {
  brightestNear,
  discFrame,
  MLY_PER_KPC,
  unit,
  type Picture,
  type PicturePlace,
} from '../../closeUp/pictureSpace';
import { roundFromPicture } from '../../closeUp/roundLight';
import type { BodyVolume, Frame, Profile } from '../../closeUp/volume';
import type { SheetLayer } from '../../data/closeUpSheets';

const DEG = Math.PI / 180;

/** The separated layers in one picture, and the size of the picture they were cut from. */
export interface Sheet {
  readonly width: number;
  readonly height: number;
  readonly layers: readonly SheetLayer[];
}

type LayerId = SheetLayer['id'];

/** The nuclei on the sky (NED, J2000 degrees). */
const NUCLEI: Readonly<Record<Exclude<LayerId, 'tail'>, readonly [number, number]>> = {
  ngc7317: [338.9661143, 33.9449348],
  ngc7318a: [338.9864035, 33.9656356],
  ngc7318b: [338.99327, 33.966057],
  ngc7319: [339.0147724, 33.97572037],
  ngc7320: [339.0140833, 33.94811111],
};

/**
 * How far each is set beyond the group's middle, kpc. Imagined, but for the side of it NGC 7318B
 * is on, which papers argue about: see `INTRUDER_KPC`.
 */
const DEPTHS = { ngc7319: 0, ngc7318a: 0, ngc7317: 30 } as const;

/**
 * NGC 7318B falls through the group some 900 km/s faster towards us than the rest, and its gas
 * is striking the group's now, so it is near: at that speed it crosses 20 kpc in about 20 million
 * years. Moles et al. (1997), Sulentic et al. (2001) and Yttergren et al. (2021) have it coming
 * in from behind; Iglesias-Páramo et al. (2012) assume it is already in front.
 */
export const INTRUDER_KPC = 20;

export const INTRUDER_ID = 'quintet-ngc7318b';

const exponential = (height: number): Profile => ({ kind: 'exponential', height });

function towards(ra: number, dec: number, distance: number): Triple {
  return [
    distance * Math.cos(dec * DEG) * Math.cos(ra * DEG),
    distance * Math.cos(dec * DEG) * Math.sin(ra * DEG),
    distance * Math.sin(dec * DEG),
  ];
}

/** `point`, `kpc` further from Earth along the same line of sight. */
function further(point: Triple, kpc: number): Triple {
  const [x, y, z] = unit(point);
  const by = kpc * MLY_PER_KPC;
  return [point[0] + x * by, point[1] + y * by, point[2] + z * by];
}

/** `frame`, `kpc` further from Earth. */
export const frameFurther = (frame: Frame, kpc: number): Frame => ({
  ...frame,
  centre: further(frame.centre, kpc),
});

/** One layer cut from the sheet, and where it lies in space, given where the whole picture does. */
export function layerOf(
  sheetPicture: Picture,
  sheet: Sheet,
  whole: PicturePlace,
  id: LayerId,
): { readonly picture: Picture; readonly place: PicturePlace } {
  const box = sheet.layers.find((layer) => layer.id === id);
  if (box === undefined) throw new Error(`No layer for ${id}`);
  const { width, height } = box;
  const rgb = new Float32Array(width * height * 3);
  for (let row = 0; row < height; row++) {
    const from = ((box.y + row) * sheetPicture.width + box.x) * 3;
    rgb.set(sheetPicture.rgb.subarray(from, from + width * 3), row * width * 3);
  }
  const across = ((box.left + width / 2) / sheet.width) * 2 - 1;
  const along = 1 - ((box.top + height / 2) / sheet.height) * 2;
  const at = (axis: 0 | 1 | 2) =>
    whole.centre[axis] + whole.right[axis] * across + whole.up[axis] * along;
  const sized = (edge: Triple, by: number): Triple => [edge[0] * by, edge[1] * by, edge[2] * by];
  return {
    picture: { width, height, rgb },
    place: {
      centre: [at(0), at(1), at(2)],
      right: sized(whole.right, width / sheet.width),
      up: sized(whole.up, height / sheet.height),
    },
  };
}

/** How a spiral of the group is turned, and how its light is spread. */
interface Spiral {
  /** Its long axis and the side farther from us, degrees east of north; its tilt from face on. */
  readonly angle: number;
  readonly tilt: number;
  readonly farSide: number;
  /** Its maps' half-width, kpc, and texels a side. */
  readonly extent: number;
  readonly size: number;
  /** Its older stars' height, and its young stars' and glowing gas's, kpc. */
  readonly height: number;
  readonly thin: number;
  /** Its bulge's half-light radius, kpc; none for a layer without one. */
  readonly bulge?: number;
}

/** NGC 7318B's outline and tilt are Sulentic et al.'s (2001), its north side the nearer if its
 * arms trail; NGC 7319's its outline's in RC3 and HyperLEDA, which side is nearer not known. */
const SPIRALS = {
  ngc7318b: { angle: 24, tilt: 52, farSide: 114, extent: 46, size: 768, height: 0.6, thin: 0.25 },
  ngc7319: { angle: 112, tilt: 41, farSide: 202, extent: 36, size: 640, height: 0.5, thin: 0.2 },
  tail: { angle: 112, tilt: 41, farSide: 202, extent: 95, size: 384, height: 1.5, thin: 1 },
  /** Flat, and square to our line of sight: a stand-in for a galaxy that is not here. */
  ngc7320: { angle: 0, tilt: 0, farSide: 90, extent: 44, size: 512, height: 0.05, thin: 0.05 },
} as const satisfies Partial<Record<LayerId, Spiral>>;

/** NGC 7320 at its own distance: its outline in RC3 (132° east of north, 51% as wide as it is
 * long) is that of a thin disc tilted by about 60°. Which side is nearer is not known. Webb
 * shows its stars one by one: a disc as thick as such galaxies are would smear each along its
 * tilt, so it is drawn thinner. */
const FOREGROUND_DISC: Spiral = {
  angle: 132,
  tilt: 60,
  farSide: 42,
  extent: 5.6,
  size: 768,
  height: 0.03,
  thin: 0.02,
};

/** A disc from its layer. Webb's infrared light passes through dust that dims visible light, and
 * its orange is dust glowing, so none of it is taken to be dimmed. */
function spiral(
  id: string,
  { picture, place }: ReturnType<typeof layerOf>,
  centre: Triple,
  shape: Spiral,
  kpc: number,
  detail: number,
): BodyVolume {
  const { extent, height, thin, bulge } = shape;
  const frame = discFrame(centre, shape.angle, shape.tilt, shape.farSide);
  const layers = { old: exponential(height), young: exponential(thin), dust: exponential(thin) };
  const disc = discFromPicture(picture, place, frame, {
    size: Math.round(shape.size * detail),
    extent,
    layers,
    smoothing: 1.2,
    clear: true,
    ...(bulge === undefined
      ? {}
      : { bulge: sersicGaussians(1.5, bulge, 0.75), bulgeRadius: bulge }),
  });
  return {
    id,
    frame: frameFurther(frame, kpc),
    old: disc.old,
    young: disc.young,
    dust: null,
    reddening: [1, 1, 1],
    layers,
    round: disc.bulge,
    box: [extent, extent, Math.max(7 * height, (bulge ?? 0) * 4)],
    focus: 1,
    edgeLight: 0.4,
  };
}

/** A round galaxy from its layer: flattened Gaussians, taken to be seen from its side, so that
 * it is no rounder on the sky than in space. */
function elliptical(
  id: string,
  { picture, place }: ReturnType<typeof layerOf>,
  centre: Triple,
  { angle, radius, kpc }: { angle: number; radius: number; kpc: number },
): BodyVolume {
  const frame = discFrame(centre, angle, 88, angle + 90);
  const round = roundFromPicture(picture, place, frame, {
    radius,
    stride: 3,
    sigmas: widths(0.25, radius / 2, 10),
    qs: [0.75, 0.9, 1],
    passes: 1,
  });
  const flat = exponential(1);
  return {
    id,
    frame: frameFurther(frame, kpc),
    old: null,
    young: null,
    dust: null,
    reddening: [1, 1, 1],
    layers: { old: flat, young: flat, dust: flat },
    round,
    box: [1.3 * radius, 1.3 * radius, 1.3 * radius],
    fadeRadius: 1.3 * radius,
    focus: 0.8,
  };
}

/** The four of the group, the tail drawn out of it, and NGC 7320's stand-in, last. `detail`: how
 * fine their maps are; less for a quicker, coarser build. */
export function quintet(
  sheetPicture: Picture,
  sheet: Sheet,
  whole: PicturePlace,
  detail = 1,
): BodyVolume[] {
  const distance = Math.hypot(...whole.centre);
  const layer = (id: LayerId) => layerOf(sheetPicture, sheet, whole, id);
  const nucleus = (id: keyof typeof NUCLEI) => {
    const { picture, place } = layer(id);
    return brightestNear(place, picture, towards(...NUCLEI[id], distance), 8);
  };
  const seyfert = nucleus('ngc7319');
  return [
    spiral(
      'quintet-ngc7319',
      layer('ngc7319'),
      seyfert,
      { ...SPIRALS.ngc7319, bulge: 1.6 },
      0,
      detail,
    ),
    spiral(
      INTRUDER_ID,
      layer('ngc7318b'),
      nucleus('ngc7318b'),
      { ...SPIRALS.ngc7318b, bulge: 2.4 },
      INTRUDER_KPC,
      detail,
    ),
    elliptical('quintet-ngc7318a', layer('ngc7318a'), nucleus('ngc7318a'), {
      angle: 20,
      radius: 8,
      kpc: DEPTHS.ngc7318a,
    }),
    elliptical('quintet-ngc7317', layer('ngc7317'), nucleus('ngc7317'), {
      angle: 110,
      radius: 18,
      kpc: DEPTHS.ngc7317,
    }),
    spiral('quintet-tail', layer('tail'), seyfert, SPIRALS.tail, DEPTHS.ngc7319, detail),
    {
      ...spiral(
        'quintet-ngc7320',
        layer('ngc7320'),
        nucleus('ngc7320'),
        SPIRALS.ngc7320,
        0,
        detail,
      ),
      onOurLine: true,
    },
  ];
}

/** NGC 7320 alone, `whole` being where the picture would be at its distance. */
export function foreground(
  sheetPicture: Picture,
  sheet: Sheet,
  whole: PicturePlace,
  detail = 1,
): BodyVolume[] {
  const layer = layerOf(sheetPicture, sheet, whole, 'ngc7320');
  const near = towards(...NUCLEI.ngc7320, Math.hypot(...whole.centre));
  const nucleus = brightestNear(layer.place, layer.picture, near, 8);
  return [spiral('ngc7320', layer, nucleus, FOREGROUND_DISC, 0, detail)];
}
