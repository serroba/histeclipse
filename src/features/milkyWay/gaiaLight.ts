/**
 * How the stars Gaia measured are drawn from outside (#2340): which of them, how strongly, and in
 * what colour. They take over from the Hipparcos stars as the camera leaves those behind, and go
 * with the Galaxy.
 *
 * Pure.
 */

import type { GaiaStars } from '../../data/gaiaStars';
import { stillHere } from './measuredPart';
import { deepHeat, modelBlend } from './starLight';

/** Light-years from Earth between which their file is worth asking for. */
const WANTED_FROM = 3000;
const WANTED_TO = 404_000;
/** CSS px² a star covers, near enough. */
const STAR_AREA = 2.5;
/** How many deep they may lie over their part of the picture: beyond that fewer are drawn. */
const DEEPEST = 0.8;
/** How much light they add there together... */
const TOGETHER = 0.25;
/** ...and the most any one of them adds. */
const ALONE = 0.7;
/** How much stronger they are while colour says how we know it, and they are what is known. */
const KNOWN = 2.5;

/** Whether the camera is where the stars are seen, `lightYears` from Earth. */
export function gaiaWanted(lightYears: number): boolean {
  return lightYears > WANTED_FROM && lightYears < WANTED_TO;
}

/** How many of `count` to draw where their reach is `radius` CSS px on screen: they lie in a
 * random order, so the first are as fair a sample as all. */
export function gaiaDrawn(count: number, radius: number): number {
  return Math.min(count, Math.round((DEEPEST * Math.PI * radius ** 2) / STAR_AREA));
}

/** How strongly each is drawn, 0 to 1, with the camera `lightYears` from Earth: together they
 * give about the same light however close they lie on screen, and never run into one white blot.
 * Stronger where `known`: the view whose colour says how we know it. */
export function gaiaStrength(
  count: number,
  radius: number,
  lightYears: number,
  known = false,
): number {
  const shown = modelBlend(lightYears) * stillHere(lightYears);
  const drawn = gaiaDrawn(count, radius);
  if (shown <= 0 || drawn === 0) return 0;
  const deep = (drawn * STAR_AREA) / (Math.PI * radius ** 2);
  return shown * Math.min(ALONE, (TOGETHER / deep) * (known ? KNOWN : 1));
}

/**
 * A star's temperature from its BP−RP colour: Mucciarelli, Bellazzini & Massari (2021), for giants
 * with the Sun's metals, most of these stars. Carried on past the colours they fitted (0.33 to
 * 1.81), and kept to the temperatures stars have. Dust reddens a star, so some are hotter.
 */
export function temperatureFromBpRp(colour: number): number {
  const theta = 0.5323 + 0.4775 * colour - 0.0344 * colour ** 2;
  return Math.min(30_000, Math.max(2500, 5040 / Math.max(0.1, theta)));
}

/** Red, green, blue and strength per star, a byte each: its colour, and more for more light. */
export function gaiaColours({ count, absolute, colour }: GaiaStars): Uint8Array {
  const bytes = new Uint8Array(count * 4);
  // The file has at most 256 colours: each is worked out once, not for every star.
  const known = new Map<number, readonly number[]>();
  for (let star = 0; star < count; star += 1) {
    const measured = colour[star] ?? Number.NaN;
    let rgb = known.get(measured);
    if (rgb === undefined) {
      rgb = Number.isNaN(measured)
        ? [255, 255, 255]
        : deepHeat(temperatureFromBpRp(measured)).map((value) => Math.round(value * 255));
      known.set(measured, rgb);
    }
    bytes.set(rgb, star * 4);
    const light = Math.min(1, Math.max(0.35, 0.35 + (3 - (absolute[star] ?? 3)) * 0.13));
    bytes[star * 4 + 3] = Math.round(light * 255);
  }
  return bytes;
}
