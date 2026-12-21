// @vitest-environment happy-dom
import {
  type Color,
  LinearSRGBColorSpace,
  Matrix4,
  type Points,
  type ShaderMaterial,
  Vector3,
} from 'three';
import { expect, it, vi } from 'vitest';
import type { LayerHost } from '../../globe/layerHost';
import { galaxyPoints, pointSize } from './galaxyPoints';

const cloud = (n: number) => ({
  positions: new Float32Array(n * 3).fill(1),
  distances: new Float32Array(n).fill(100),
  kinds: new Uint8Array(n),
});

function setup() {
  const drawOver = vi.fn<LayerHost['drawOver']>();
  const layer = galaxyPoints({ drawOver });
  const view = {
    width: 1000,
    height: 600,
    matrix: new Matrix4().makeScale(2, 3, 4),
    eye: new Vector3(),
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

const count = (p: Points) => p.geometry.getAttribute('position').count;
const uniforms = (p: Points | undefined) => (p?.material as ShaderMaterial).uniforms;

it('draws nothing over the frame until a shown cloud has loaded', () => {
  const { drawOver, layer, view } = setup();
  layer.draw(view, 500, 1, () => 1);
  expect(drawOver).not.toHaveBeenCalled();
  layer.put('0/0', cloud(2));
  layer.draw(view, 500, 1, () => 0);
  expect(drawOver).not.toHaveBeenCalled();
  layer.draw(view, 500, 1, (key) => (key === '0/0' ? 1 : 0));
  expect(drawOver).toHaveBeenCalledOnce();
});

it('carries the view’s matrix, the range and each cloud’s fade to the GPU each frame', () => {
  const { drawOver, layer, view, drawn } = setup();
  layer.put('local', cloud(3));
  layer.put('1/4', cloud(4));
  layer.put('local', cloud(5));
  expect(layer.count).toBe(9);
  layer.draw(view, 1234, 1, (key) => (key === 'local' ? 1 : key === '1/4' ? 0.5 : 0));
  const camera = drawOver.mock.lastCall?.[1];
  expect(camera?.projectionMatrix.equals(view.matrix)).toBe(true);
  const points = drawn();
  expect(points).toHaveLength(2);
  const local = points.find((p) => count(p) === 5);
  const tile = points.find((p) => count(p) === 4);
  expect(local?.visible).toBe(true);
  expect(uniforms(local)['range']?.value).toBe(1234);
  expect(uniforms(local)['pointSize']?.value).toBe(pointSize(1000, window.devicePixelRatio));
  expect(uniforms(tile)['opacity']?.value).toBeCloseTo(
    (uniforms(local)['opacity']?.value as number) / 2,
  );
  expect(tile?.geometry.getAttribute('kind').count).toBe(4);
  layer.drop('1/4');
  layer.drop('missing');
  expect(layer.count).toBe(5);
  layer.dispose();
  expect(layer.count).toBe(0);
  layer.draw(view, 1234, 1, () => 1);
  expect(drawOver).toHaveBeenCalledOnce();
});

it('fades with the universe’s clock, and draws nothing before the galaxies formed (#1950)', () => {
  const { drawOver, layer, view, drawn } = setup();
  layer.put('local', cloud(3));
  layer.draw(view, 500, 0.5, () => 1);
  expect(uniforms(drawn()[0])['opacity']?.value).toBeCloseTo(0.225);
  layer.draw(view, 500, 0, () => 1);
  expect(drawOver).toHaveBeenCalledOnce();
});

it('lights only the past light cone’s shell when given one, and none otherwise (#1953)', () => {
  const { layer, view, drawn } = setup();
  layer.put('local', cloud(3));
  layer.draw(view, 500, 1, () => 1);
  expect(uniforms(drawn()[0])['shell']?.value).toBe(-1);
  layer.draw(view, 500, 1, () => 1, 5200);
  expect(uniforms(drawn()[0])['shell']?.value).toBe(5200);
  const shader = (drawn()[0]?.material as ShaderMaterial).vertexShader;
  expect(shader).toContain('distance < shell');
});

it('colours each population apart, in the order of the tiles’ kinds, then 6dFGS', () => {
  const { layer, view, drawn } = setup();
  layer.put('local', cloud(1));
  layer.draw(view, 1, 1, () => 1);
  const colours = uniforms(drawn()[0])['colours']?.value as Color[];
  expect(colours.map((c) => c.getHex(LinearSRGBColorSpace))).toEqual([
    0x87bedf, 0xe8a18d, 0x8fd3b6, 0xbc9af5, 0xe6cf86,
  ]);
});

it('dims each point as the crowd shrinks on screen, to a floor', () => {
  const { layer, view, drawn } = setup();
  layer.put('local', cloud(1));
  const opacity = (range: number) => {
    layer.draw(view, range, 1, () => 1);
    return uniforms(drawn()[0])['opacity']?.value as number;
  };
  const near = opacity(6000);
  expect(opacity(1000)).toBe(near);
  expect(opacity(24000)).toBeCloseTo(near / 2);
  expect(opacity(1e6)).toBeCloseTo(near * 0.3);
});

it('keeps points a pixel or two across, smaller on a phone, capped at twice the density', () => {
  expect(pointSize(1000, 1)).toBe(1.6);
  expect(pointSize(400, 1)).toBe(1.3);
  expect(pointSize(1000, 3)).toBe(3.2);
});
