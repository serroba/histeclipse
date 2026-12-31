/** The pin, the point the camera orbits and the source of the pulse share
 * one position. Galactic longitude increases towards model +x. */
import { LY_PER_KPC } from '../../astro/milkyWay';
import { sunInModel } from './galaxyPlacement';
import { DISTANCE } from './flareTime';

const longitude = (10 * Math.PI) / 180;
const latitude = (-0.24 * Math.PI) / 180;
const distance = DISTANCE / LY_PER_KPC;
const plane = distance * Math.cos(latitude);
const sun = sunInModel(0);

export const MAGNETAR = [
  plane * Math.sin(longitude),
  sun[1] - plane * Math.cos(longitude),
  sun[2] + distance * Math.sin(latitude),
] as const;
