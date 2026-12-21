// @vitest-environment happy-dom
import { Matrix4, Vector3, type InstancedMesh } from 'three';
import { describe, expect, it } from 'vitest';

import { lightsLayer } from './lightsLayer';
import { testExtraction } from './testExtraction';
import { testHost } from './testHost';

const extraction = testExtraction();

function meshes(globe: ReturnType<typeof testHost>) {
  const glows = globe.earth.getObjectByName('extraction-glows') as InstancedMesh | undefined;
  const glints = globe.earth.getObjectByName('extraction-glints') as InstancedMesh | undefined;
  return { glows, glints };
}

/** How wide an instance is drawn, and where. */
function placed(mesh: InstancedMesh | undefined, i: number): { size: number; at: Vector3 } {
  const matrix = new Matrix4();
  mesh?.getMatrixAt(i, matrix);
  const at = new Vector3().setFromMatrixPosition(matrix);
  return { size: new Vector3().setFromMatrixScale(matrix).x, at };
}

describe('the lights on the ground (#2076)', () => {
  it('makes nothing until shown, then a glow for each country and a glint for each mine', () => {
    const globe = testHost();
    const layer = lightsLayer(globe.host);
    layer.update(null);
    expect(meshes(globe).glows).toBeUndefined();
    layer.update({ extraction, year: 1754 });
    const { glows, glints } = meshes(globe);
    expect(glows?.count).toBe(2);
    expect(glints?.count).toBe(2);
    expect(placed(glows, 1).size).toBeCloseTo(0.36);
    expect(placed(glows, 0).at.length()).toBeCloseTo(1.002);
    expect(placed(glints, 0).size).toBe(0);
    expect(globe.requestRender).toHaveBeenCalled();
  });

  it('draws a record with no mines, with nothing to glint', () => {
    const globe = testHost();
    lightsLayer(globe.host).update({ extraction: { ...extraction, mines: [] }, year: 1754 });
    const { glows, glints } = meshes(globe);
    expect(glows?.count).toBe(2);
    expect(glints?.count).toBe(0);
    expect(glints?.instanceColor).toBeNull();
  });

  it('hides when off and shows the same meshes again', () => {
    const globe = testHost();
    const layer = lightsLayer(globe.host);
    layer.update({ extraction, year: 1750 });
    const { glows } = meshes(globe);
    layer.update(null);
    expect(glows?.visible).toBe(false);
    layer.update({ extraction, year: 1753 });
    expect(meshes(globe).glows).toBe(glows);
    expect(glows?.visible).toBe(true);
    layer.dispose?.();
  });
});
