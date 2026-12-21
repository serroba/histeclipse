import { Matrix4, Vector3, type WebGLRenderTarget } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import type { Projection } from '../../globe/galaxyProjection';
import { volumeDetail } from './volumeDetail';

function view(width = 390, height = 844, x = 0): Projection {
  return {
    width,
    height,
    matrix: new Matrix4(),
    eye: new Vector3(x, 0, 0),
    stretch: 1,
    closer: 1,
    horizonMly: 1,
    project: () => null,
  };
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('refines a still phone view in complete strips, reuses it and stops on the next gesture', () => {
  vi.useFakeTimers();
  vi.stubGlobal('devicePixelRatio', 3);
  const draw = vi.fn();
  const detail = volumeDetail(draw);
  let covered = 0;
  let height = 0;
  const trace = vi.fn((target: WebGLRenderTarget, steps: number) => {
    if (!target.scissorTest) {
      expect(target.width * target.height).toBeLessThanOrEqual(85000);
      expect(steps).toBe(28);
    } else {
      height = target.height;
      expect(target.width * height).toBeLessThanOrEqual(430000);
      expect(steps).toBe(112);
      expect(target.scissor.y).toBe(covered);
      covered += target.scissor.w;
    }
  });
  const render = () => detail.draw(view(), 1, true, trace);
  const preview = render();
  expect(render()).toBe(preview);
  vi.advanceTimersByTime(150);
  expect(draw).toHaveBeenCalledOnce();
  for (let i = 0; i < 15; i++) expect(render()).toBe(preview);
  const sharp = render();
  expect(sharp).not.toBe(preview);
  expect(covered).toBe(height);
  expect(render()).toBe(sharp);
  expect(trace).toHaveBeenCalledTimes(17);
  expect(detail.draw(view(844, 390), 1, true, trace)).toBe(preview);
  detail.dispose();
  expect(vi.getTimerCount()).toBe(0);
});

it('backs off on slow frames and abandons a partially refined desktop view on movement', () => {
  vi.useFakeTimers();
  const detail = volumeDetail(vi.fn());
  const trace = vi.fn<(target: WebGLRenderTarget, steps: number) => void>();
  const render = (x: number) => detail.draw(view(1350, 850, x), 1, true, trace);
  const preview = render(0);
  vi.advanceTimersByTime(300);
  expect(render(0)).toBe(preview);
  expect(trace.mock.lastCall?.[1]).toBe(144);
  for (let x = 1; x <= 6; x++) {
    vi.advanceTimersByTime(45);
    expect(render(x)).toBe(preview);
  }
  expect(trace.mock.lastCall?.[1]).toBe(22);
  vi.advanceTimersByTime(200);
  render(6);
  expect(trace.mock.lastCall?.[0].scissor.y).toBe(0);
  detail.dispose();
});
