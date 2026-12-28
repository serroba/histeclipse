/**
 * What was measured of each star round the Sun, as the view from outside the Solar System draws it
 * (#2338): its colour is its temperature, its size and glow the light it gives off. Worked out
 * once for each star when its file arrives; each frame the shader only mixes (`starsShader.ts`).
 *
 * The colours are deeper than the eye would see: real star colours are pale (Harre & Heller
 * 2021), and on a phone a pale orange point cannot be told from a pale blue one. The key and the
 * layer's sources say so.
 *
 * Pure.
 */

import { absoluteMagnitude, type NearbyStars } from '../../data/nearbyStars';
import { heatColor, temperatureFromBV } from '../../sky/starColor';

type Triple = readonly [number, number, number];

/** How far the blackbody colour is pushed from white: each channel raised to this power. */
const DEPTH = 2.2;
/** The Sun's absolute V magnitude (IAU 2015 nominal: 4.83 in V). */
const SUN_ABSOLUTE = 4.83;
/** CSS px across of a star that gives off the Sun's light... */
const SUN_SIZE = 3;
/** ...px more for each magnitude more light: 2.5 times the light, half a pixel. */
const PER_MAGNITUDE = 0.5;
/** The smallest and the largest a star is drawn: the faintest still a point with a colour. */
const SMALLEST = 1.8;
const LARGEST = 9;

/** Light-years from Earth between which the drawing goes from "as seen" to "by its light"... */
const LIGHT_FROM = 1;
const LIGHT_BY = 10;
/** ...and gives way again as the Galaxy comes into view whole: to the mark of the part they
 * are of it (`measuredPart.ts`, #2340), one passing into the other. */
const MODEL_FROM = 4600;
const MODEL_BY = 12_000;
/** Light-years between which the view fills with stars, and each is drawn smaller and fainter. */
const CROWDED_FROM = 100;
const CROWDED_BY = 1500;
/** Light-years between which the few stars in view give way to hundreds. */
const ROOMY_TO = 15;
const ROOMY_UNTIL = 150;

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** A star's colour by its temperature, from its B−V index: white when it was not measured. */
export function deepColour(bv: number | null): Triple {
  return bv === null ? [1, 1, 1] : deepHeat(temperatureFromBV(Math.min(2, Math.max(-0.4, bv))));
}

/** The colour of something glowing at `kelvin`, as deep as the stars are drawn. */
export function deepHeat(kelvin: number): Triple {
  const [red, green, blue] = heatColor(kelvin, 1);
  return [red ** DEPTH, green ** DEPTH, blue ** DEPTH];
}

/** CSS px across for a star of this absolute magnitude: by the light it gives off, wherever the
 * camera is. Even steps in magnitude, as the eye judges light, and never a disc that hides others. */
export function lightSize(absolute: number): number {
  const size = SUN_SIZE + PER_MAGNITUDE * (SUN_ABSOLUTE - absolute);
  return Math.min(LARGEST, Math.max(SMALLEST, size));
}

/**
 * How far the stars are drawn by their light, 0 to 1, with the camera `lightYears` from Earth:
 * not at all among the planets, where they are the sky as seen from here; wholly among the stars;
 * and not at all again once the Galaxy is seen whole, where they were never more than a speck.
 */
export function lightBlend(lightYears: number): number {
  return smooth(LIGHT_FROM, LIGHT_BY, lightYears) * (1 - modelBlend(lightYears));
}

/** How far the stars have given way to the mark of them all, 0 to 1: not at all within 4,600
 * light-years, wholly where the Galaxy is seen whole. */
export function modelBlend(lightYears: number): number {
  return smooth(MODEL_FROM, MODEL_BY, lightYears);
}

/** How crowded the view is with stars, 0 to 1: where thousands share it, most are drawn as dust
 * and only those that give off the most light stand out (`starsShader.ts`). */
export function crowding(lightYears: number): number {
  return smooth(Math.log(CROWDED_FROM), Math.log(CROWDED_BY), Math.log(Math.max(1, lightYears)));
}

/** How much room each star has, 1 to 0: among the few nearest the Sun each is drawn larger. */
export function roominess(lightYears: number): number {
  return 1 - smooth(Math.log(ROOMY_TO), Math.log(ROOMY_UNTIL), Math.log(Math.max(1, lightYears)));
}

/** Each star's deep colour and its size by light, in the order of the file. */
export interface StarLight {
  /** Linear r, g, b per star. */
  readonly deep: Float32Array;
  /** CSS px across per star. */
  readonly light: Float32Array;
}

export function starLight(stars: NearbyStars['stars']): StarLight {
  const deep = new Float32Array(stars.length * 3);
  const light = new Float32Array(stars.length);
  stars.forEach(([, , parallax, vmag, bv], k) => {
    deep.set(deepColour(bv), k * 3);
    light[k] = lightSize(absoluteMagnitude(vmag, parallax));
  });
  return { deep, light };
}
