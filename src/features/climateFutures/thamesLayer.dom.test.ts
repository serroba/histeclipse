// @vitest-environment happy-dom
import {
  Vector4,
  type LineSegments,
  type Mesh,
  type ShaderMaterial,
  type WebGLRenderer,
} from 'three';
import * as v from 'valibot';
import { expect, it, vi } from 'vitest';

import file from '../../../public/data/thames-areas.json';
import { ThamesAreasSchema } from '../../data/thamesAreas';
import { setBend } from '../../globe/earthBend';
import type { SurfacePin } from '../../globe/layerHost';
import { testHost } from '../extraction/testHost';
import { thamesLayer } from './thamesLayer';

const plan = v.parse(ThamesAreasSchema, file);

function drawn() {
  const globe = testHost();
  const show = vi.fn<(pins: readonly SurfacePin[] | null) => void>();
  const layer = thamesLayer({ ...globe.host, surfaceLabels: () => ({ show, move: vi.fn() }) });
  const group = globe.earth.getObjectByName('thames-areas');
  if (group === undefined) throw new Error('not on Earth');
  return { globe, layer, show, group, parts: group.children as (Mesh | LineSegments)[] };
}

it('lays the areas out once, each in its colour and with its name', () => {
  const { globe, layer, show, group, parts } = drawn();
  layer.update(null);
  expect(group.visible).toBe(false);
  expect(show).not.toHaveBeenCalled();
  layer.update({ plan, first: null });
  layer.update({ plan, first: null });
  expect(group.visible).toBe(true);
  expect(globe.container.dataset['thamesAreas']).toBe('on');
  expect(show).toHaveBeenCalledOnce();
  expect(show.mock.lastCall?.[0]?.map(({ element }) => element.textContent)).toEqual(
    plan.areas.map(({ name }) => name),
  );
  // The area flown to is named before its neighbours.
  const picked = plan.areas[4] ?? null;
  layer.update({ plan, first: picked });
  expect(show.mock.lastCall?.[0]?.[0]?.element.textContent).toBe(picked?.name);
  expect(show.mock.lastCall?.[0]).toHaveLength(23);
  const tint = parts[0]?.geometry.getAttribute('tint');
  const colours = new Set(
    Array.from({ length: tint?.count ?? 0 }, (_, i) => tint?.getX(i).toFixed(3)),
  );
  expect(colours.size).toBe(3);
  const [fill] = parts;
  layer.update(null);
  expect(show).toHaveBeenLastCalledWith(null);
  layer.update({ plan, first: null });
  expect(parts).toHaveLength(2);
  expect(parts[0]).toBe(fill);
  layer.dispose?.();
  expect(globe.earth.children).toHaveLength(0);
  expect(globe.container.children).toHaveLength(0);
});

it('goes with the ground as the globe opens into a map', () => {
  const { globe, layer, parts } = drawn();
  layer.update({ plan, first: null });
  const [fill] = parts;
  if (fill === undefined) throw new Error('nothing drawn');
  const material = fill.material as ShaderMaterial;
  const fold = (): unknown => {
    fill.onBeforeRender(
      null as unknown as WebGLRenderer,
      globe.scene,
      globe.camera,
      fill.geometry,
      material,
      globe.earth,
    );
    return (material.uniforms['earthFold']?.value as Vector4).toArray();
  };
  expect(fold()).toEqual([0, 0, 0, 1]);
  setBend(globe.camera, new Vector4(1, 0.1, 0.9, 0.02));
  expect(fold()).toEqual([1, 0.1, 0.9, 0.02]);
  setBend(globe.camera, null);
  expect(fold()).toEqual([0, 0.1, 0.9, 0.02]);
});
