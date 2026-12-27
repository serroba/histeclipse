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
import { STEPS } from './thamesModel';
import { BARRIER } from './thamesReach';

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
  layer.update({ plan, first: null, step: null });
  layer.update({ plan, first: null, step: null });
  expect(group.visible).toBe(true);
  expect(globe.container.dataset['thamesAreas']).toBe('on');
  expect(show).toHaveBeenCalledOnce();
  // The barrier is named first, plainly: no step is followed.
  expect(show.mock.lastCall?.[0]?.map(({ element }) => element.textContent)).toEqual([
    'Thames Barrier',
    ...plan.areas.map(({ name }) => name),
  ]);
  expect(show.mock.lastCall?.[0]?.[0]?.element.classList.contains('is-lit')).toBe(false);
  // The area flown to is named before its neighbours, and before the barrier beside it.
  const picked = plan.areas[4] ?? null;
  layer.update({ plan, first: picked, step: null });
  expect(show.mock.lastCall?.[0]?.[0]?.element.textContent).toBe(picked?.name);
  expect(show.mock.lastCall?.[0]?.[1]?.element.textContent).toBe('Thames Barrier');
  expect(show.mock.lastCall?.[0]).toHaveLength(24);
  const tint = parts[0]?.geometry.getAttribute('tint');
  const colours = new Set(
    Array.from({ length: tint?.count ?? 0 }, (_, i) => tint?.getX(i).toFixed(3)),
  );
  expect(colours.size).toBe(3);
  const [fill] = parts;
  layer.update(null);
  expect(show).toHaveBeenLastCalledWith(null);
  layer.update({ plan, first: null, step: null });
  expect(parts).toHaveLength(2);
  expect(parts[0]).toBe(fill);
  layer.dispose?.();
  expect(globe.earth.children).toHaveLength(0);
  expect(globe.container.children).toHaveLength(0);
});

it('makes fainter the areas a step is not about, and says beside them what it is about (#2396)', () => {
  const { layer, show, parts } = drawn();
  const step = (year: number) => STEPS.find((each) => each.year === year) ?? null;
  const glow = () => {
    const attribute = parts[0]?.geometry.getAttribute('glow');
    const each = Array.from({ length: attribute?.count ?? 0 }, (_, i) => attribute?.getX(i));
    return { faint: each.filter((value) => value !== 1).length, of: each.length };
  };
  const said = () => show.mock.lastCall?.[0] ?? [];
  const barrierLit = () => said()[0]?.element.classList.contains('is-lit');
  layer.update({ plan, first: null, step: null });
  expect(glow().faint).toBe(0);
  // 2040: the walls downstream. The barrier's future is chosen too, so it is lit.
  layer.update({ plan, first: null, step: step(2040) });
  const downstream = glow();
  expect(downstream.faint).toBeGreaterThan(0);
  expect(downstream.faint).toBeLessThan(downstream.of);
  const [barrier, walls, ...names] = said();
  expect(barrier?.element.textContent).toBe('Thames Barrier');
  expect(barrier?.point).toEqual(BARRIER);
  // Moved for room, a line of its own leads back to the barrier.
  expect(barrier?.leader?.className).toBe('thames-lead');
  expect(barrierLit()).toBe(true);
  expect(walls?.element.className).toBe('empire-label thames-says');
  expect(walls?.element.textContent).toBe('Some walls here stand 30 to 60 cm higher');
  // The names of the areas it is about come first; the rest are fainter, as their land is.
  expect(names.map(({ element }) => element.classList.contains('is-dim'))).toEqual([
    ...Array.from({ length: 13 }, () => false),
    ...Array.from({ length: 10 }, () => true),
  ]);
  expect(names[0]?.element.textContent).toBe('Greenwich');
  // The same step again draws nothing anew; the next lights the other side, and not the barrier.
  layer.update({ plan, first: null, step: step(2040) });
  expect(show).toHaveBeenCalledTimes(2);
  layer.update({ plan, first: null, step: step(2050) });
  expect(glow().faint).not.toBe(downstream.faint);
  expect(barrierLit()).toBe(false);
  expect(said()[1]?.element.textContent).toBe('Some walls here stand about 50 cm higher');
  // A step about the barrier alone: it is lit, and every area as bright as the others.
  layer.update({ plan, first: null, step: step(2030) });
  expect(glow().faint).toBe(0);
  expect(barrierLit()).toBe(true);
  expect(said()).toHaveLength(24);
});

it('goes with the ground as the globe opens into a map', () => {
  const { globe, layer, parts } = drawn();
  layer.update({ plan, first: null, step: null });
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
