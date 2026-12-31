/** One position for the pick in the rotating Milky Way and the wave in the
 * face-on view. Galactic longitude increases towards model +x. */
import { PerspectiveCamera } from 'three';
import { LY_PER_KPC } from '../../astro/milkyWay';
import { sunInModel } from './galaxyPlacement';
import { DISTANCE } from './flareTime';
import { DISC } from './windMap';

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

export const SOURCE = {
  x: DISC.x - MAGNETAR[0] * DISC.perKpc,
  y: DISC.y + MAGNETAR[1] * DISC.perKpc,
};

export interface FlareLens {
  camera: PerspectiveCamera | null;
}

/** Look down the Galactic pole with the frame's ruler on the disc. Keep
 * the globe camera untouched so returning restores the reader's bearing. */
export function flareCamera(frame: DOMRect, globe: DOMRect): PerspectiveCamera {
  const height = 80;
  const focal = (height * DISC.perKpc * frame.width) / 480;
  const fov = (360 / Math.PI) * Math.atan(globe.height / (2 * focal));
  const camera = new PerspectiveCamera(fov, globe.width / globe.height, 1, 200);
  camera.position.z = height;
  camera.rotation.z = Math.PI;
  camera.setViewOffset(
    globe.width,
    globe.height,
    globe.width / 2 - (frame.left - globe.left + (DISC.x * frame.width) / 480),
    globe.height / 2 - (frame.top - globe.top + (DISC.y * frame.height) / 400),
    globe.width,
    globe.height,
  );
  camera.updateMatrixWorld();
  return camera;
}
