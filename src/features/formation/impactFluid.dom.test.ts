// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import type { Color, Mesh, ShaderMaterial } from 'three';
import {
  Group,
  PerspectiveCamera,
  Points,
  Scene,
  type Object3D,
  type Vector2,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three';

import { ADDED_LIGHT } from '../../globe/addedLight';
import { impactFluid } from './impactFluid';
import { readImpactRun } from './impactRun';
import { SMALL, writeRun } from './impactRun.fixture';

const run = readImpactRun(writeRun(SMALL));

/** A renderer that notes what is drawn where. */
function noting(width: number, height: number) {
  let target: WebGLRenderTarget | null = null;
  let alpha = 0.7;
  const drawn: { target: WebGLRenderTarget | null; what: Object3D | undefined }[] = [];
  const renderer = {
    autoClear: false,
    getDrawingBufferSize: (size: Vector2) => size.set(width, height),
    getRenderTarget: () => target,
    setRenderTarget: (next: WebGLRenderTarget | null) => (target = next),
    getClearColor: (color: Color) => color.set(0x112233),
    getClearAlpha: () => alpha,
    setClearColor: vi.fn((_: unknown, next: number) => (alpha = next)),
    render: (scene: Scene) => drawn.push({ target, what: scene.children[0] }),
  };
  return { renderer: renderer as unknown as WebGLRenderer, drawn };
}

function shown(mostPixels: number, width = 800, height = 400) {
  const fluid = impactFluid(run, mostPixels);
  const group = new Group();
  group.add(fluid.object);
  const camera = new PerspectiveCamera(50, width / height, 0.1, 500);
  camera.position.set(0, 0, 9);
  camera.updateMatrixWorld();
  const [surface, vapour] = fluid.object.children as [
    Mesh<never, ShaderMaterial>,
    Points<never, ShaderMaterial>,
  ];
  const { renderer, drawn } = noting(width, height);
  surface.onBeforeRender(
    renderer,
    new Scene(),
    camera,
    surface.geometry,
    surface.material,
    fluid.object,
  );
  return {
    fluid,
    group,
    surface,
    vapour,
    renderer,
    drawn,
    value: (name: string): unknown => surface.material.uniforms[name]?.value,
  };
}

describe('the simulated impact as a fluid', () => {
  it('draws its balls aside, smooths them, and leaves the renderer as it was', () => {
    const { renderer, drawn, value } = shown(1e6);
    expect(drawn[0]?.what).toBeInstanceOf(Points);
    // Across and down, at each of three widths, ending where the surface reads it.
    expect(drawn).toHaveLength(7);
    expect(drawn.at(-1)?.target).toBe(drawn[0]?.target);
    expect(value('image')).toBe(drawn[0]?.target?.texture);
    expect(renderer.getRenderTarget()).toBeNull();
    expect(renderer.getClearAlpha()).toBe(0.7);
    expect(renderer.autoClear).toBe(false);
  });

  it('works its surface out at no more pixels than asked, as the camera sees it', () => {
    const { drawn, value } = shown(80_000);
    const target = drawn[0]?.target;
    expect((target?.width ?? 0) * (target?.height ?? 0)).toBeCloseTo(80_000, -3);
    expect(value('middle')).toBeCloseTo(9);
    expect(value('far')).toBe(500);
    // The view's half height at a distance of one.
    expect((value('slope') as Vector2).y).toBeCloseTo(Math.tan((25 * Math.PI) / 180));
    expect(value('canvasPixels')).toBeGreaterThan(value('pixels') as number);
  });

  it('adds its vapour as light the page cannot lose', () => {
    const { material } = shown(1e6).vapour;
    expect(material).toMatchObject(ADDED_LIGHT);
    expect(material.fragmentShader).toContain('gl_FragColor = asLight(');
  });

  it('fades, hides, takes new places, and lets go of what it made', () => {
    const { fluid, group, vapour, value } = shown(1e6);
    fluid.show(0.4);
    expect(value('opacity')).toBe(0.4);
    fluid.show(0);
    expect(fluid.object.visible).toBe(false);
    const position = vapour.geometry as unknown as {
      getAttribute(name: string): { version: number };
    };
    const before = position.getAttribute('position').version;
    fluid.moved();
    expect(position.getAttribute('position').version).toBe(before + 1);
    fluid.dispose();
    expect(group.children).toHaveLength(0);
  });
});
