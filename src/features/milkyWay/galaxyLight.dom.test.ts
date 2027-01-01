// @vitest-environment happy-dom
import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Matrix4,
  PerspectiveCamera,
  Points,
  type Scene,
  type ShaderMaterial,
} from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { LayerHost } from '../../globe/layerHost';
import { lightRatio, movement, outside, softScale } from './galaxyLight';
import { galaxyPictureFragment } from './galaxyLightShader';
import { everyNthFirst } from './galaxyLightParts';
import { galaxyStars } from './galaxyStars';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** A host whose graphics can add light up in `extension`, or not at all; how it is drawn on. */
function setup(extension: string | null) {
  const container = document.createElement('div');
  Object.defineProperty(container, 'clientWidth', { value: 409 });
  Object.defineProperty(container, 'clientHeight', { value: 879 });
  const canvas = document.createElement('canvas');
  container.append(canvas);
  vi.spyOn(canvas, 'getContext').mockReturnValue({
    getExtension: (name: string) => (name === extension ? {} : null),
  } as unknown as WebGL2RenderingContext);
  const camera = new PerspectiveCamera(40, 409 / 879, 0.1, 1e4);
  const host = {
    container,
    camera,
    drawOver: vi.fn<(scene: Scene) => void>(),
    renderToTexture: vi.fn(),
    requestRender: vi.fn(),
  };
  const group = new Group();
  const stars = galaxyStars(host as unknown as LayerHost, group);
  const from = (x: number, y: number, z: number) => {
    camera.position.set(x, y, z);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);
  };
  const points = () => group.children.filter((child) => child instanceof Points);
  /** The uniforms of the picture laid over the frame last. */
  const picture = () => {
    const mesh = host.drawOver.mock.lastCall?.[0].children[0] as unknown as {
      material: ShaderMaterial;
    };
    return mesh.material.uniforms;
  };
  from(0, -2, 40);
  return { host, group, stars, from, points, picture };
}

const BRIGHT = { old: 1, arms: 1 } as const;
const TODAY = { ma: 0 } as const;

describe('the Galaxy drawn as light', () => {
  it('stays points where the browser cannot add light up', () => {
    const { host, stars, points } = setup(null);
    stars.place(0);
    stars.show(1, BRIGHT, TODAY);
    stars.draw();
    expect(points().every(({ visible }) => visible)).toBe(true);
    expect(host.drawOver).not.toHaveBeenCalled();
  });

  it.each(['EXT_color_buffer_float', 'EXT_color_buffer_half_float'])(
    'with %s draws dust, soft light and single stars once for a view, and lays them over it',
    (extension) => {
      const { host, stars, points, picture } = setup(extension);
      stars.place(0);
      stars.show(1, BRIGHT, TODAY);
      stars.draw();
      expect(points().some(({ visible }) => visible)).toBe(false);
      expect(host.renderToTexture).toHaveBeenCalledTimes(3);
      expect(picture()['fade']?.value).toBe(1);
      stars.draw();
      // The same view: the textures are kept.
      expect(host.renderToTexture).toHaveBeenCalledTimes(3);
      expect(host.drawOver).toHaveBeenCalledTimes(2);
    },
  );

  it('draws again for another moment, another topic and another view', () => {
    const { host, stars, from } = setup('EXT_color_buffer_float');
    const passes = () => {
      host.renderToTexture.mockClear();
      stars.draw();
      return host.renderToTexture.mock.calls.length;
    };
    stars.place(0);
    stars.show(1, BRIGHT, TODAY);
    expect(passes()).toBe(3);
    stars.place(30);
    expect(passes()).toBe(3);
    stars.show(1, { old: 0.4, arms: 1 }, TODAY);
    expect(passes()).toBe(3);
    from(5, 5, 40);
    expect(passes()).toBe(3);
    expect(passes()).toBe(0);
    // Still for a while: a frame is asked for, with every pixel.
    vi.runAllTimers();
    expect(host.requestRender).toHaveBeenCalledTimes(1);
    expect(passes()).toBe(3);
  });

  it('draws again once the browser has dropped its graphics and given them back', () => {
    const { host, stars } = setup('EXT_color_buffer_float');
    stars.place(0);
    stars.show(1, BRIGHT, TODAY);
    stars.draw();
    host.renderToTexture.mockClear();
    host.container.querySelector('canvas')?.dispatchEvent(new Event('webglcontextrestored'));
    stars.draw();
    expect(host.renderToTexture).toHaveBeenCalledTimes(3);
    stars.draw();
    expect(host.renderToTexture).toHaveBeenCalledTimes(3);
  });

  it('is as opaque as it is bright, so a wide-colour screen shows it', () => {
    expect(galaxyPictureFragment).toMatch(/gl_FragColor = asLight\([^;]+;\s*}\s*$/);
  });

  it('turns grey while colour says how we know it', () => {
    const { stars, picture } = setup('EXT_color_buffer_float');
    stars.place(0);
    stars.show(1, BRIGHT, TODAY);
    stars.known(true);
    stars.draw();
    expect(picture()['grey']?.value).toBe(1);
    stars.known(false);
    stars.draw();
    expect(picture()['grey']?.value).toBe(0);
  });

  it('shows individual stars around black holes and clears them on return', () => {
    const { host, stars, from, group, points } = setup('EXT_color_buffer_float');
    const shown = () => points().some(({ visible }) => visible);
    stars.place(0);
    stars.show(1, BRIGHT, { ma: 0, atCentre: true });
    // The black hole chosen, but seen from far off: still light.
    stars.draw();
    expect(host.drawOver).toHaveBeenCalledTimes(1);
    expect(shown()).toBe(false);
    host.drawOver.mockClear();
    from(0, -0.1, 0.1);
    stars.draw();
    expect(host.drawOver).not.toHaveBeenCalled();
    expect(shown()).toBe(true);
    expect(host.requestRender).toHaveBeenCalled();
    stars.show(1, BRIGHT, { ma: 0, selected: 'gaia-bh1' });
    from(0, 8.1, 0.1);
    stars.draw();
    expect(shown()).toBe(true);
    stars.show(1, BRIGHT, TODAY);
    stars.draw();
    expect(host.drawOver).not.toHaveBeenCalled();
    expect(shown()).toBe(false);
    from(0, 0, 40);
    group.visible = false;
    stars.draw();
    expect(host.drawOver).not.toHaveBeenCalled();
    stars.show(1, BRIGHT, null);
  });
});

describe('how much of the light shows, and how finely', () => {
  it('shows from above the disc or beyond its edge, and not within it', () => {
    const camera = new PerspectiveCamera();
    const at = (x: number, y: number, z: number) => {
      camera.position.set(x, y, z);
      return outside(camera, new Matrix4());
    };
    expect(at(0, 8, 0.03)).toBe(0);
    expect(at(0, 8, 9)).toBe(1);
    expect(at(0, 30, 0)).toBe(1);
    expect(at(0, 8, 1.5)).toBeGreaterThan(0);
    expect(at(0, 8, 1.5)).toBeLessThan(1);
  });

  it('draws fewer pixels while the view moves, and never more than the screen has', () => {
    expect(lightRatio(409, 879, 2, true)).toBeLessThan(lightRatio(409, 879, 2, false));
    expect(lightRatio(409, 879, 1, false)).toBe(1);
    expect(lightRatio(1280, 800, 3, false)).toBeLessThan(2);
  });

  it('draws the soft light coarser the nearer it is, and coarser still while the view moves', () => {
    expect(softScale(30, false)).toBeCloseTo(0.3);
    expect(softScale(30, true)).toBeCloseTo(0.15);
    expect(softScale(1000, false)).toBe(0.2);
    expect(softScale(1, true)).toBe(0.5);
  });

  it('puts one star in three first, then the rest, sharing their places', () => {
    const all = new BufferGeometry();
    const position = new BufferAttribute(new Float32Array(7 * 3), 3);
    all.setAttribute('position', position);
    const ordered = everyNthFirst(all, 3);
    expect([...(ordered.getIndex()?.array ?? [])]).toEqual([0, 3, 6, 1, 2, 4, 5]);
    expect(ordered.getAttribute('position')).toBe(position);
  });

  it('is moving from a change until the view has been still a while', () => {
    const settled = vi.fn();
    const moves = movement(settled);
    expect(moves('a')).toBe(false);
    expect(moves('b')).toBe(true);
    expect(moves('b')).toBe(true);
    vi.runAllTimers();
    expect(settled).toHaveBeenCalledTimes(1);
    expect(moves('b')).toBe(false);
  });
});
