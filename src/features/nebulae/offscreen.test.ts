import { Object3D, PerspectiveCamera, type Texture, type Vector2, type WebGLRenderer } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { offscreen, type Offscreen } from './offscreen';

afterEach(() => {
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

it('draws smaller while a gesture runs slowly, and grows back when it speeds up', () => {
  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const volume = offscreen(renderer(800, 600), new Object3D());
  const width = () => picture(volume).width;
  const camera = new PerspectiveCamera();
  for (let i = 0; i < 40; i++) {
    now += 60;
    volume.render(camera, 0.5);
  }
  expect(width()).toBeLessThan(400);
  expect(width()).toBeGreaterThanOrEqual(400 * 0.45 - 30);
  for (let i = 0; i < 200; i++) {
    now += 8;
    volume.render(camera, 0.5);
  }
  expect(width()).toBe(400);
  // A pause between gestures says nothing about speed.
  now += 5000;
  volume.render(camera, 0.5);
  expect(width()).toBe(400);
  volume.dispose();
});
