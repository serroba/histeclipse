/**
 * The lights (#2076): each country glows on the ground where its name goes, as bright and as wide
 * as its fossil CO₂ that year, tinted by the fuel it burned most (`FUEL_TINT`). The mines
 * Jasansky et al. (2023) give production for glint white from the first year each reported.
 *
 * Three.js glue; what it draws is worked out in `model.ts` and `lightsMarks.ts`.
 */

import {
  AdditiveBlending,
  Color,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three';

import { geoToVector } from '../../globe/geo';
import { glowTexture } from '../../globe/glowTexture';
import type { LayerFactory } from '../../globe/layerHost';
import { countryGlow, mineGlint } from './lightsMarks';
import type { Extraction } from './model';

export interface LightsInput {
  readonly extraction: Extraction;
  readonly year: number;
}

const FACING = new Vector3(0, 0, 1);

/** A matrix that lays a unit square flat on the ground at `at`, `size` across. */
function onGround(
  at: readonly [number, number],
  lift: number,
  size: number,
  out: Matrix4,
): Matrix4 {
  const [x, y, z] = geoToVector({ latitude: at[0], longitude: at[1] }, lift);
  const place = new Vector3(x, y, z);
  const turn = new Quaternion().setFromUnitVectors(FACING, place.clone().normalize());
  return out.compose(place, turn, new Vector3(size, size, size));
}

export const lightsLayer: LayerFactory<LightsInput | null> = (host) => {
  const texture = glowTexture(false);
  const square = new PlaneGeometry(1, 1);
  const material = new MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
  let meshes: { readonly glows: InstancedMesh; readonly glints: InstancedMesh } | null = null;

  /** The countries' glows and the mines' glints, made the first time they are shown. */
  function made(extraction: Extraction): { glows: InstancedMesh; glints: InstancedMesh } {
    if (meshes === null) {
      const glows = new InstancedMesh(square, material, extraction.countries.length);
      glows.name = 'extraction-glows';
      const glints = new InstancedMesh(square, material, extraction.mines.length);
      glints.name = 'extraction-glints';
      for (const mesh of [glows, glints]) mesh.frustumCulled = false;
      host.onEarth.add(glows, glints);
      meshes = { glows, glints };
    }
    return meshes;
  }

  return {
    update(input) {
      for (const mesh of meshes === null ? [] : [meshes.glows, meshes.glints]) {
        mesh.visible = input !== null;
      }
      host.requestRender();
      if (input === null) return;
      const { extraction, year } = input;
      const shown = made(extraction);
      const matrix = new Matrix4();
      const colour = new Color();
      countryGlow(extraction, year).forEach((glow, i) => {
        shown.glows.setMatrixAt(i, onGround(glow.at, 1.002, glow.size, matrix));
        shown.glows.setColorAt(i, colour.setRGB(...glow.tint));
      });
      mineGlint(extraction, year).forEach((glint, i) => {
        shown.glints.setMatrixAt(i, onGround(glint.at, 1.003, glint.size, matrix));
        shown.glints.setColorAt(i, colour.setRGB(0.85, 0.95, 1));
      });
      for (const mesh of [shown.glows, shown.glints]) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      texture.dispose();
      square.dispose();
      material.dispose();
    },
  };
};
