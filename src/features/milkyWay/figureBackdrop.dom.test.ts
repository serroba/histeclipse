// @vitest-environment happy-dom
import type * as Three from 'three';
import { Camera, Matrix4, Scene, type Points } from 'three';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { figureBackdrop } from './figureBackdrop';
import type { FigureSource } from './figureSources';
import type { FigureFrame } from './figureProjection';

const gpu = vi.hoisted(() => ({
  render: vi.fn<(scene: Scene) => void>(),
  resize: vi.fn(),
  release: vi.fn(),
}));
vi.mock('three', async (original) => ({
  ...(await original<typeof Three>()),
  WebGLRenderer: class {
    setPixelRatio = vi.fn();
    setSize = gpu.resize;
    render = gpu.render;
    dispose = vi.fn();
    forceContextLoss = gpu.release;
  },
}));

const stars = {
  count: 1,
  positions: new Float32Array([10, 2, 1]),
  absolute: new Float32Array([4]),
  colours: new Float32Array([1, 0.9, 0.8]),
  groups: new Float32Array(1),
  deep: new Float32Array(3),
  light: new Float32Array(1),
};
function frame(step: number): FigureFrame {
  const centre = { x: 165, y: 210 };
  return {
    step,
    scale: 240,
    stereo: 0,
    view: new Matrix4(),
    stars: new Map(),
    offset: centre,
    core: centre,
    sun: centre,
    across: 1000,
    grouped: step === 2,
  };
}
beforeEach(() => {
  vi.stubGlobal('WebGL2RenderingContext', vi.fn());
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as WebGL2RenderingContext);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it('adds measured stars on arrival, reuses both clouds across zooms and releases their buffers', async () => {
  const field = document.createElement('div');
  const plot = figureBackdrop(field, () => Promise.resolve(stars));
  if (!plot) throw new Error('No plot');
  plot.paint(frame(0), 330, 420);
  await Promise.resolve();
  const scene = gpu.render.mock.lastCall?.[0];
  expect(scene?.children).toHaveLength(1);
  const nearby = scene?.children[0] as Points;
  expect(nearby.geometry.getAttribute('position').array).toBe(stars.positions);
  plot.paint(frame(1), 330, 420);
  expect(gpu.resize).toHaveBeenCalledOnce();
  const galaxy = scene?.children[1] as Points;
  expect(galaxy.geometry.getAttribute('position').count).toBeGreaterThan(100000);
  expect(nearby.visible && galaxy.visible).toBe(true);
  plot.paint(frame(2), 330, 420);
  expect(nearby.visible).toBe(false);
  plot.paint(frame(0), 330, 440);
  expect(nearby.visible).toBe(true);
  expect(galaxy.visible).toBe(false);
  expect(gpu.resize).toHaveBeenCalledTimes(2);
  expect(scene?.children).toHaveLength(2);
  const overlay = new Scene();
  plot.drawOver(overlay, new Camera());
  expect(gpu.render.mock.lastCall?.[0]).toBe(overlay);
  plot.paint(frame(3), 330, 440);
  expect(galaxy.visible).toBe(false);
  const release = vi.spyOn(galaxy.geometry, 'dispose');
  plot.dispose();
  expect(release).toHaveBeenCalledOnce();
  expect(gpu.release).toHaveBeenCalledOnce();
});

it('still draws the galaxy with an unavailable catalogue and ignores late data after close', async () => {
  const field = document.createElement('div');
  const offline = figureBackdrop(field, () => Promise.resolve(null));
  await Promise.resolve();
  expect(gpu.render).not.toHaveBeenCalled();
  offline?.paint(frame(2), 330, 420);
  expect(gpu.render.mock.lastCall?.[0].children).toHaveLength(1);
  offline?.dispose();
  const late = figureBackdrop(field, () => Promise.resolve(stars));
  late?.dispose();
  await Promise.resolve();
  expect(gpu.render).toHaveBeenCalledOnce();
});

it('uses the same observer for Gaia, the model and their overlay without doubling Hipparcos', async () => {
  const source: FigureSource = {
    mode: 'Gaia',
    sample: { ...stars, reach: 10000, count: 1, colour: new Float32Array([1]), hipparcos: [0] },
  };
  const plot = figureBackdrop(document.createElement('div'), () => Promise.resolve(stars), source);
  if (!plot) throw new Error('No plot');
  const wide = frame(2);
  wide.across = 95000;
  plot.paint(wide, 330, 420);
  await Promise.resolve();
  const scene = gpu.render.mock.lastCall?.[0];
  const measured = scene?.children[0] as Points;
  const hip = scene?.children[1] as Points;
  expect(measured.geometry.getAttribute('position').array).toBe(stars.positions);
  expect(measured.geometry.drawRange.count).toBe(1);
  expect(hip.visible).toBe(false);
  const release = vi.spyOn(measured.geometry, 'dispose');
  source.mode = 'Both';
  plot.paint(wide, 330, 420);
  const model = scene?.children[2] as Points;
  expect(model.visible && measured.visible).toBe(true);
  expect((model.material as Three.ShaderMaterial).uniforms).toBe(
    (measured.material as Three.ShaderMaterial).uniforms,
  );
  source.mode = 'Gaia';
  plot.paint(wide, 330, 420);
  expect(model.visible).toBe(false);
  source.mode = 'Model';
  plot.paint(frame(1), 330, 420);
  expect(measured.visible).toBe(false);
  expect(hip.visible).toBe(true);
  expect(scene?.children).toHaveLength(3);
  plot.dispose();
  expect(release).toHaveBeenCalledOnce();
});
