/**
 * Lights laid on the ground (#2076): countries' glows in their own colours, and mines' white
 * glints over them. Fossil CO₂'s (`lightsLayer.ts`) and the metals' (#2075) are drawn with it.
 *
 * Three.js glue; what they draw is worked out in `lightsMarks.ts` and `metals/model.ts`.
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
import type { Glow, Mark } from './lightsMarks';

/** What to light. */
export interface GroundLights {
  readonly glows: readonly Glow[];
  readonly glints: readonly Mark[];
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

export const groundLights: LayerFactory<GroundLights | null> = (host) => {
  const texture = glowTexture(false);
  const square = new PlaneGeometry(1, 1);
  const material = new MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
  const meshes: Record<'glows' | 'glints', InstancedMesh | null> = { glows: null, glints: null };

  /** The mesh for one kind of light, made the first time, and again where there are more or fewer. */
  function made(kind: 'glows' | 'glints', count: number): InstancedMesh {
    const before = meshes[kind];
    if (before?.instanceMatrix.count === count) return before;
    before?.removeFromParent();
    before?.dispose();
    const mesh = new InstancedMesh(square, material, count);
    mesh.name = `extraction-${kind}`;
    mesh.frustumCulled = false;
    host.onEarth.add(mesh);
    meshes[kind] = mesh;
    return mesh;
  }

  return {
    update(input) {
      for (const mesh of [meshes.glows, meshes.glints]) {
        if (mesh !== null) mesh.visible = input !== null;
      }
      host.requestRender();
      if (input === null) return;
      const glows = made('glows', input.glows.length);
      const glints = made('glints', input.glints.length);
      const matrix = new Matrix4();
      const colour = new Color();
      input.glows.forEach((glow, i) => {
        glows.setMatrixAt(i, onGround(glow.at, 1.002, glow.size, matrix));
        glows.setColorAt(i, colour.setRGB(...glow.tint));
      });
      input.glints.forEach((glint, i) => {
        glints.setMatrixAt(i, onGround(glint.at, 1.003, glint.size, matrix));
        glints.setColorAt(i, colour.setRGB(0.85, 0.95, 1));
      });
      for (const mesh of [glows, glints]) {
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
