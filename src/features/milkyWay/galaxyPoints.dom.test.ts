// @vitest-environment happy-dom
import { Matrix4, type Points, type ShaderMaterial } from 'three';
import { expect, it, vi } from 'vitest';
import type { LayerHost } from '../../globe/layerHost';
import { galaxyPoints, pointSize } from './galaxyPoints';

const cloud = (n: number) => ({
  positions: new Float32Array(n * 3).fill(1),
  distances: new Float32Array(n).fill(100),
});

function setup() {
  const drawOver = vi.fn<LayerHost['drawOver']>();
  const layer = galaxyPoints({ drawOver });
  const view = {
    width: 1000,
    height: 600,
    matrix: new Matrix4().makeScale(2, 3, 4),
    stretch: 1,
    closer: 1,
    horizonMly: 46_186,
    project: () => null,
  };
  const drawn = () => {
    const scene = drawOver.mock.lastCall?.[0];
    return (scene?.children ?? []) as Points[];
  };
  return { drawOver, layer, view, drawn };
}

const none = { field: false, red: false, quasars: false };

it('draws nothing over the frame until a shown population has loaded', () => {
  const { drawOver, layer, view } = setup();
  layer.draw(view, 500, 1, { ...none, field: true });
  expect(drawOver).not.toHaveBeenCalled();
  layer.set('red', cloud(2));
  layer.draw(view, 500, 1, { ...none, field: true });
  expect(drawOver).not.toHaveBeenCalled();
  layer.draw(view, 500, 1, { ...none, red: true });
  expect(drawOver).toHaveBeenCalledOnce();
});

it('carries the view’s matrix and the range to the GPU each frame, replacing a reloaded population', () => {
  const { drawOver, layer, view, drawn } = setup();
  layer.set('field', cloud(3));
  layer.set('quasars', cloud(4));
  layer.set('field', cloud(5));
  layer.draw(view, 1234, 1, { ...none, field: true });
  const camera = drawOver.mock.lastCall?.[1];
  expect(camera?.projectionMatrix.equals(view.matrix)).toBe(true);
  const points = drawn();
  expect(points).toHaveLength(2);
  const count = (p: Points) => p.geometry.getAttribute('position').count;
  const field = points.find((p) => count(p) === 5);
  const quasars = points.find((p) => count(p) === 4);
  expect(field?.visible).toBe(true);
  expect(quasars?.visible).toBe(false);
  const uniforms = (field?.material as ShaderMaterial).uniforms;
  expect(uniforms['range']?.value).toBe(1234);
  expect(uniforms['pointSize']?.value).toBe(pointSize(1000, window.devicePixelRatio));
  layer.dispose();
  layer.draw(view, 1234, 1, { field: true, red: true, quasars: true });
  expect(drawOver).toHaveBeenCalledOnce();
});

it('keeps points a pixel or two across, smaller on a phone, capped at twice the density', () => {
  expect(pointSize(1000, 1)).toBe(1.6);
  expect(pointSize(400, 1)).toBe(1.3);
  expect(pointSize(1000, 3)).toBe(3.2);
});

it('fades with the universe’s clock, and draws nothing before the galaxies formed (#1950)', () => {
  const { drawOver, layer, view, drawn } = setup();
  layer.set('field', cloud(3));
  layer.draw(view, 500, 0.5, { ...none, field: true });
  const uniforms = (drawn()[0]?.material as ShaderMaterial).uniforms;
  expect(uniforms['opacity']?.value).toBeCloseTo(0.225);
  layer.draw(view, 500, 0, { ...none, field: true });
  expect(drawOver).toHaveBeenCalledOnce();
});
