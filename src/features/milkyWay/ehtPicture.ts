/**
 * The Event Horizon Telescope's picture of Sagittarius A* (ESO's copy, eso2208-eht-mwa, CC BY
 * 4.0), laid over the black hole in 3D as seen from Earth: north up, east to the left, its ring as
 * wide on the sky as the telescope measured it, so the picture and the black hole drawn from the
 * stars' orbits can be held one against the other.
 */

import {
  Matrix4,
  type Mesh,
  type MeshBasicMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
} from 'three';

/** The ring's radius in the telescope's picture, in its half-width: measured on ESO's copy
 * (eso2208-eht-mwa), where the light round the centre is brightest, 234 of its 640 pixels. */
const RING_IN_PICTURE = 234 / 640;
/** The ring's width across on the sky, microarcseconds (EHT Collaboration 2022, Paper I,
 * doi:10.3847/2041-8213/ac6674): 51.8 ± 2.3. */
const RING_MICROARCSEC = 51.8;

/**
 * The matrix laying the telescope's picture at the black hole, in AU on the sky's axes, as seen
 * from Earth: north up, east to the left, its ring as wide as the telescope measured it at
 * `distanceKpc`.
 */
export function photoMatrix(distanceKpc: number): Matrix4 {
  // AU across = arcseconds × kpc × 1000.
  const ringAu = (RING_MICROARCSEC / 2) * 1e-6 * distanceKpc * 1000;
  const width = (2 * ringAu) / RING_IN_PICTURE;
  // The picture's right is west (−east), its up north; the sky's axes are north, east, away.
  return new Matrix4()
    .makeBasis(new Vector3(0, -1, 0), new Vector3(1, 0, 0), new Vector3(0, 0, 1))
    .scale(new Vector3(width, width, 1));
}

/** The telescope's picture, loaded the first time it is wanted. */
export function pictureOnce(photo: Mesh): (address: string, then: () => void) => void {
  let loaded: string | null = null;
  return (address: string, then: () => void) => {
    if (loaded === address) return;
    loaded = address;
    new TextureLoader().load(address, (texture) => {
      texture.colorSpace = SRGBColorSpace;
      (photo.material as MeshBasicMaterial).map = texture;
      (photo.material as MeshBasicMaterial).needsUpdate = true;
      then();
    });
  };
}
