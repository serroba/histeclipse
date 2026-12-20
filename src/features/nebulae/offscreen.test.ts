import { Object3D, PerspectiveCamera, type Texture, type Vector2, type WebGLRenderer } from 'three';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Offscreen, offscreen as Make } from './offscreen';

/** Frames asked for and not yet come. */
let frames: FrameRequestCallback[] = [];
/** A fresh module each test: the scale a volume learns carries over to the next one. */
let offscreen: typeof Make;

beforeEach(async () => {
  vi.resetModules();
  ({ offscreen } = await import('./offscreen'));
  frames = [];
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => frames.push(f));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** The picture the volume was last drawn into. */
const picture = (volume: Offscreen) =>
  (volume.quad.material.uniforms['image']?.value as Texture).image as {
    width: number;
    height: number;
  };

function renderer(width: number, height: number) {
  return {
    getDrawingBufferSize: (size: Vector2) => size.set(width, height),
    getRenderTarget: () => null,
    setRenderTarget: vi.fn(),
    setClearColor: vi.fn(),
    clear: vi.fn(),
    render: vi.fn(),
  } as unknown as WebGLRenderer;
}

it('draws the volume at a share of the canvas, at most 700k pixels', () => {
  const volume = offscreen(renderer(800, 600), new Object3D());
  volume.render(new PerspectiveCamera(), 0.5);
  expect(picture(volume)).toMatchObject({ width: 400, height: 300 });
  const large = offscreen(renderer(4000, 3000), new Object3D());
  large.render(new PerspectiveCamera(), 0.5);
  const image = picture(large);
  // Whole pixels: within a row of the cap.
  expect(image.width * image.height).toBeLessThanOrEqual(700_000 + image.width);
  volume.dispose();
  large.dispose();
});

it('draws smaller after two slow frames or one far too slow, and grows back only after a quick run', () => {
  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const volume = offscreen(renderer(800, 600), new Object3D());
  const width = () => picture(volume).width;
  const camera = new PerspectiveCamera();
  /** Draw, then let the next frame come `cost` ms later. */
  const frame = (cost: number) => {
    volume.render(camera, 0.5);
    now += cost;
    for (const f of frames.splice(0)) f(now);
  };
  // One slow frame may be the page busy elsewhere: nothing changes yet.
  frame(100);
  frame(10);
  frame(100);
  expect(width()).toBe(400);
  // Twice running is the GPU.
  frame(100);
  frame(100);
  expect(width()).toBe(200);
  // A frame seconds long is the GPU at once: a software renderer falls to the least size.
  frame(10);
  frame(2000);
  frame(2000);
  expect(width()).toBe(100);
  // Draws in one frame are timed once.
  volume.render(camera, 0.5);
  volume.render(camera, 0.5);
  expect(frames).toHaveLength(1);
  frame(10);
  // Quick frames broken by a middling one do not grow it: the camera may be outside the gas.
  for (let i = 0; i < 40; i++) frame(i % 4 === 3 ? 30 : 10);
  expect(width()).toBe(100);
  // A long quick run does, step by step.
  for (let i = 0; i < 60; i++) frame(10);
  expect(width()).toBe(400);
  volume.dispose();
});

it('starts the next nebula at the scale the last one learned', () => {
  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const camera = new PerspectiveCamera();
  const first = offscreen(renderer(800, 600), new Object3D());
  first.render(camera, 0.5);
  now += 2000;
  for (const f of frames.splice(0)) f(now);
  first.dispose();
  const next = offscreen(renderer(800, 600), new Object3D());
  next.render(camera, 0.5);
  expect(picture(next).width).toBe(200);
  next.dispose();
});
