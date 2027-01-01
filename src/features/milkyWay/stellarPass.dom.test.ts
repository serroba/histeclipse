// @vitest-environment happy-dom
import { Matrix4, Vector3 } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { shownInView } from './galaxyVolumeView';
import { NEIGHBOURS } from './neighbours';
import { placePicture } from './pictureInSpace';
import { stellarPass } from './stellarPass';

const placed = placePicture(
  { ra: 202.46806, dec: 47.21317, width: 573.7, height: 398.1, up: 91.91 },
  28,
);
const packets = { xyz: new Int16Array([1, 2, 3]), light: new Uint8Array([5, 6, 7, 8]) };
const field = { populations: packets, knots: packets, dust: packets };
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function setup() {
  const container = document.createElement('div');
  const canvas = document.createElement('canvas');
  container.append(canvas);
  const context = vi
    .spyOn(canvas, 'getContext')
    .mockReturnValue({ getExtension: () => ({}) } as unknown as WebGL2RenderingContext);
  const host = {
    container,
    drawOver: vi.fn(),
    renderToTexture: vi.fn(),
    requestRender: vi.fn(),
    maxAnisotropy: 1,
  };
  const view = {
    width: 390,
    height: 844,
    stretch: 1,
    closer: 1,
    horizonMly: 30,
    matrix: new Matrix4(),
    eye: new Vector3(0, 0, 1),
    project: () => ({ x: 0, y: 0, scale: 100 }),
  };
  const worker = Object.assign(new EventTarget(), {
    onerror: vi.fn(),
    postMessage: vi.fn(),
    terminate: vi.fn(),
  });
  vi.stubGlobal(
    'Worker',
    vi.fn(function () {
      return worker;
    }),
  );
  const invalidate = vi.fn();
  const pass = stellarPass(host, invalidate);
  const draw = (weight = 1) => pass.draw(view, placed, weight);
  const send = (data: unknown) => worker.dispatchEvent(new MessageEvent('message', { data }));
  return { pass, draw, host, worker, send, invalidate, context, view };
}

it('renders each level when available and reuses the light and dust textures while still', () => {
  const { pass, draw, host, worker, send, view } = setup();
  expect(draw()).toBeUndefined();
  expect(worker.postMessage).toHaveBeenCalledWith({
    field: new URL('./m51/field.bin', import.meta.url).href,
    stars: new URL('./m51/stars.bin', import.meta.url).href,
  });
  send({ field });
  draw(0);
  expect(host.renderToTexture).not.toHaveBeenCalled();
  expect(draw()?.axes).toHaveLength(3);
  draw(0.5);
  expect(host.drawOver).toHaveBeenCalledTimes(2);
  expect(host.renderToTexture).toHaveBeenCalledTimes(2);
  send({ stars: packets });
  draw();
  expect(host.container.dataset['stellarCount']).toBe('1');
  expect(host.renderToTexture).toHaveBeenCalledTimes(4);
  view.matrix.makeRotationY(0.1);
  draw();
  expect(host.renderToTexture).toHaveBeenCalledTimes(6);
  // The browser dropped its graphics and gave them back: the textures are empty.
  host.container.querySelector('canvas')?.dispatchEvent(new Event('webglcontextrestored'));
  draw();
  expect(host.renderToTexture).toHaveBeenCalledTimes(8);
  send({ done: true });
  expect(worker.terminate).toHaveBeenCalledOnce();
  pass.dispose();
  expect(host.container.dataset['stellarCount']).toBeUndefined();
});

it('keeps the field if desktop detail fails but falls back if the base failed', () => {
  const { pass, draw, view, worker, send } = setup();
  view.width = 1200;
  draw();
  expect(worker.postMessage).toHaveBeenCalledWith({
    field: new URL('./m51/field.bin', import.meta.url).href,
    stars: new URL('./m51/stars.bin', import.meta.url).href,
    deep: new URL('./m51/deep.bin', import.meta.url).href,
  });
  send({ field });
  send({ failed: true });
  expect(draw()?.axes).toHaveLength(3);
  pass.dispose();
  draw();
  send({ failed: true });
  expect(draw()).toBeNull();
  pass.dispose();
});

it('ignores late messages after leaving and handles unavailable WebGL', () => {
  const { pass, draw, send, invalidate, context } = setup();
  draw();
  pass.dispose();
  send({ field });
  expect(invalidate).not.toHaveBeenCalled();
  context.mockReturnValue(null);
  expect(draw()).toBeNull();
  pass.dispose();
});

it('switches from the image to the model, then releases it on leaving M51', () => {
  const { host, view, send } = setup();
  const legacy = vi.fn(() => null);
  const shown = shownInView(host, vi.fn(), vi.fn(), legacy);
  const selection = { id: 'm51', placed, url: '/m51.webp' };
  const galaxy = NEIGHBOURS.find((g) => g.id === 'm51');
  const near = { ...view, project: () => ({ x: 195, y: 422, scale: 1e5 }) };
  const hidden = { ...view, project: () => null };
  expect(shown.draw(hidden, selection, galaxy)).toBe(0);
  expect(shown.discFrame()).toBeUndefined();
  send({ field });
  expect(shown.draw(near, selection, galaxy)).toBe(1);
  expect(shown.discFrame()?.axes).toHaveLength(3);
  expect(host.container.dataset['bodyVolume']).toBe('m51');
  expect(shown.draw(hidden, selection, galaxy)).toBe(0);
  expect(host.container.dataset['bodyVolume']).toBeUndefined();
  expect(legacy).not.toHaveBeenCalled();
  shown.releaseStellar();
  expect(shown.discFrame()).toBeUndefined();
  expect(host.container.dataset['stellarCount']).toBeUndefined();
  shown.dispose();
});

it('falls back after a worker crash and ignores its late errors', () => {
  const { worker, draw, pass, invalidate } = setup();
  draw();
  worker.onerror();
  expect(draw()).toBeNull();
  pass.dispose();
  worker.onerror();
  expect(invalidate).toHaveBeenCalledOnce();
});
