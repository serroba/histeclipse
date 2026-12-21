/**
 * A globe for the extraction layers' tests (#2076): a real scene, camera and Earth group, a
 * container of a given size, and frames drawn by hand.
 *
 * Test support.
 */

import { Group, PerspectiveCamera, Scene, type Object3D } from 'three';
import { vi, type Mock } from 'vitest';

import type { LayerCore } from '../../globe/layerHost';

export interface TestHost {
  readonly host: LayerCore;
  readonly scene: Scene;
  /** What turns with the Earth. */
  readonly earth: Group;
  readonly camera: PerspectiveCamera;
  readonly container: HTMLElement;
  readonly requestRender: Mock<() => void>;
  /** A frame drawn: the world placed, then what follows the camera. */
  frame(): void;
}

export function testHost(width = 1200, height = 800): TestHost {
  const scene = new Scene();
  const earth = new Group();
  scene.add(earth);
  const camera = new PerspectiveCamera(40, width / height, 0.01, 100);
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);
  const container = document.createElement('div');
  Object.defineProperty(container, 'clientWidth', { value: width });
  Object.defineProperty(container, 'clientHeight', { value: height });
  const frames: (() => void)[] = [];
  const requestRender = vi.fn<() => void>();
  const host = {
    scene,
    camera,
    container,
    onEarth: { add: (...objects: Object3D[]) => earth.add(...objects) },
    afterRender: (place: () => void) => frames.push(place),
    requestRender,
  } as unknown as LayerCore;
  return {
    host,
    scene,
    earth,
    camera,
    container,
    requestRender,
    frame() {
      camera.updateMatrixWorld();
      scene.updateMatrixWorld();
      for (const place of frames) place();
    },
  };
}
