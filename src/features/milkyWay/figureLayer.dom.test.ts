// @vitest-environment happy-dom
import { type LineSegments, Matrix4, PerspectiveCamera, Scene, Vector3 } from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { DepthStar } from '../../data/figureDepths';
import type { LayerHost } from '../../globe/layerHost';
import type { FigureInSpace } from './figureInSpace';
import { figureLayer, figureParts } from './figureLayer';

// The rule chooses names a few times a second at most (`nameBoard.ts`): here every frame is late
// enough for a choice, and a kind's names are drawn the frame after it offers them.
let clock = 0;
beforeEach(() => {
  vi.spyOn(performance, 'now').mockImplementation(() => (clock += 1000));
});

type Triple = readonly [number, number, number];

function star(
  hip: number,
  position: Triple,
  certainty: DepthStar['certainty'],
  range: DepthStar['range'],
): DepthStar {
  return { hip, vmag: 2, position, lightYears: Math.hypot(...position), certainty, range };
}

/** Three stars: one sure at 10 ly, one rough at 100, one only at least 200 away. */
const NEAR = star(1, [10, 0, 0], 'sure', [9, 11]);
const MID = star(2, [0, 100, 0], 'rough', [80, 125]);
const FAR = star(3, [0, 0, 200], 'least', [200, null]);
const FIGURE: FigureInSpace = {
  name: 'Test',
  stars: [NEAR, MID, FAR],
  segments: [
    [NEAR, MID],
    [MID, FAR],
  ],
};

describe('a figure’s parts', () => {
  it('draws its lines, a sight from the Sun to each star, and a bar for each unsure one', () => {
    const parts = figureParts(FIGURE);
    expect(parts.lines).toEqual([10, 0, 0, 0, 100, 0, 0, 100, 0, 0, 0, 200]);
    expect(parts.sights).toEqual([0, 0, 0, 10, 0, 0, 0, 0, 0, 0, 100, 0, 0, 0, 0, 0, 0, 200]);
    // The rough star's bar from 80 to 125 ly; the least one's from 200 out to 400, fading.
    expect(parts.bars).toEqual([0, 80, 0, 0, 125, 0, 0, 0, 200, 0, 0, 400]);
    expect(parts.barColours.slice(0, 6)).toEqual([1, 0.72, 0.3, 1, 0.72, 0.3]);
    expect(parts.barColours.slice(6)).toEqual([1, 0.72, 0.3, 0, 0, 0]);
    expect(parts.points).toEqual([10, 0, 0, 0, 100, 0, 0, 0, 200]);
    expect(parts.colours).toEqual([0.85, 0.9, 1, 1, 0.72, 0.3, 1, 0.72, 0.3]);
  });
});

/** A globe's host, as much of it as the layer reads. */
function host(toScene: ((km: Triple) => Triple) | null) {
  const scene = new Scene();
  const container = document.createElement('div');
  Object.defineProperty(container, 'clientWidth', { value: 800 });
  Object.defineProperty(container, 'clientHeight', { value: 800 });
  const hooks: (() => void)[] = [];
  const holdPoint = vi.fn<(focus: string, at: Vector3 | null) => void>();
  const camera = new PerspectiveCamera(35, 1, 1e-4, 2e15);
  const fake = {
    scene,
    camera,
    container,
    pickable: vi.fn(),
    afterRender: (hook: () => void) => hooks.push(hook),
    requestRender: vi.fn(),
    spaceToScene: () => toScene,
    holdPoint,
  } as unknown as LayerHost<'holdPoint'>;
  const frame = () => {
    // Looking at what the layer holds the camera to: a name is drawn where its mark is on screen.
    const held = holdPoint.mock.calls.at(-1)?.[1];
    if (held) camera.lookAt(held);
    camera.updateMatrixWorld(true);
    for (const hook of [...hooks, ...hooks]) hook();
  };
  return { fake, scene, container, frame, holdPoint };
}

const SUN_KM: Triple = [1.2e8, -8e7, -3.5e7];
const toScene = (km: Triple): Triple => [km[0] / 6378, km[1] / 6378, km[2] / 6378];

describe('a figure in the globe’s own space', () => {
  it('draws it on the Galaxy’s layer, placed about the Sun, named at its middle', () => {
    const { fake, scene, container, frame, holdPoint } = host(toScene);
    const layer = figureLayer(fake);
    const group = scene.getObjectByName('constellation-in-space');
    expect(group?.visible).toBe(false);
    layer.update({ figure: FIGURE, sunKm: SUN_KM });
    frame();
    expect(group?.visible).toBe(true);
    expect(group?.layers.isEnabled(1)).toBe(true);
    expect(group?.children).toHaveLength(4);
    expect(group?.children.every((child) => child.layers.isEnabled(1))).toBe(true);
    const lines = group?.children[0] as LineSegments | undefined;
    expect(lines?.geometry.getAttribute('position').count).toBe(4);
    // The camera orbits its middle, 100 ly along each axis from the Sun, through the matrix.
    const middle = new Vector3(10 / 3, 100 / 3, 200 / 3).applyMatrix4(
      group?.matrix ?? new Matrix4(),
    );
    const held = holdPoint.mock.calls.at(-1)?.[1];
    expect(held?.distanceTo(middle)).toBeLessThan(1e-6 * middle.length());
    const name = () => container.querySelector<HTMLElement>('.figure-space-name');
    frame();
    expect([name()?.textContent, name()?.dataset['pick']]).toEqual(['Test', 'galaxy:figure']);
    // The same figure again is moved, not built again; another is built afresh.
    const first = group?.children[0];
    layer.update({ figure: FIGURE, sunKm: SUN_KM });
    expect(group?.children[0]).toBe(first);
    layer.update({ figure: { ...FIGURE, name: 'Other' }, sunKm: SUN_KM });
    expect(group?.children[0]).not.toBe(first);
    expect(group?.children).toHaveLength(4);
    // Its name too: the label is the same one, renamed.
    frame();
    expect(name()?.textContent).toBe('Other');
    expect(container.querySelectorAll('.figure-space-name')).toHaveLength(1);
    // None: hidden, its name gone.
    layer.update(null);
    expect(group?.visible).toBe(false);
    expect(holdPoint).toHaveBeenLastCalledWith('figure', null);
  });

  it('waits for the scene’s map of space', () => {
    const { fake, scene } = host(null);
    const layer = figureLayer(fake);
    layer.update({ figure: FIGURE, sunKm: SUN_KM });
    expect(scene.getObjectByName('constellation-in-space')?.visible).toBe(false);
  });
});
