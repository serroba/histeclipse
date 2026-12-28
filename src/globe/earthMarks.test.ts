import {
  Group,
  PerspectiveCamera,
  Scene,
  Sprite,
  Texture,
  type Vector2,
  Vector3,
  Vector4,
  type WebGLRenderer,
} from 'three';
import { describe, expect, it, vi } from 'vitest';
import { setBend } from './earthBend';
import { axisLabel, behindGlobe, clearPlace, createSpinAxis, PlacePin } from './earthMarks';

// The poles' labels are drawn on a canvas: not in unit tests.
vi.mock('./labelTexture', () => ({ labelTexture: () => new Texture() }));

describe('PlacePin', () => {
  it('is hidden with no place, and says so', () => {
    const dataset: DOMStringMap = {};
    const pin = new PlacePin(dataset);
    expect(pin.mesh.visible).toBe(false);
    expect(pin.place()).toBeNull();
    pin.set(null);
    expect(dataset['location']).toBe('');
  });

  it('is drawn smaller and lower as the camera nears the ground (#2060)', () => {
    const pin = new PlacePin({});
    pin.set({ latitude: 0, longitude: 0 });
    const camera = new PerspectiveCamera();
    const draw = (distance: number): void => {
      camera.position.set(distance, 0, 0);
      pin.mesh.onBeforeRender(
        null as unknown as WebGLRenderer,
        new Scene(),
        camera,
        pin.mesh.geometry,
        pin.mesh.material,
        new Group(),
      );
    };
    draw(4);
    expect(pin.mesh.scale.x).toBe(1);
    draw(1.02);
    expect(pin.mesh.scale.x).toBeCloseTo(0.01);
    expect(pin.mesh.position.x).toBeCloseTo(1.00004, 6);
    draw(4);
    expect(pin.mesh.position.x).toBeCloseTo(1.004);
    // On the opening map the fold places it, and it is left there.
    setBend(camera, new Vector4(1, 0, 0, 3));
    pin.mesh.position.set(0, 0.5, 0);
    draw(1.02);
    expect(pin.mesh.scale.x).toBeCloseTo(0.01);
    expect(pin.mesh.position.toArray()).toEqual([0, 0.5, 0]);
  });

  it('stands a little above the place, and gives the place on the ground beneath it', () => {
    const dataset: DOMStringMap = {};
    const pin = new PlacePin(dataset);
    pin.set({ latitude: 0, longitude: 0 });
    expect(pin.mesh.visible).toBe(true);
    expect(pin.mesh.position.x).toBeCloseTo(1.004);
    expect(pin.place()?.x).toBeCloseTo(1);
    expect(dataset['location']).toBe('0.00,0.00');
    pin.set({ latitude: 51.4778, longitude: -0.0015 });
    expect(dataset['location']).toBe('51.48,-0.00');
  });
});

describe('createSpinAxis', () => {
  it('is a hidden axis through the poles, each end labelled', () => {
    const axis = createSpinAxis();
    expect(axis.visible).toBe(false);
    const labels = axis.children.filter((child) => child instanceof Sprite);
    expect(labels.map(({ position }) => position.y)).toEqual([1.1, -1.1]);
    expect(axis.children).toHaveLength(3);
  });

  it('labels the same size on screen, beside the axis, the north above its point (#1614)', () => {
    const [north, south] = createSpinAxis().children.filter((child) => child instanceof Sprite);
    expect(north?.material.sizeAttenuation).toBe(false);
    expect(north?.center.y).toBe(-0);
    expect(south?.center.y).toBe(1);
    expect(axisLabel('Magnetic north', -1.1, undefined, 1).center.y).toBe(2);
    expect(north?.center.x).toBeLessThan(0);
  });
});

describe('behindGlobe (#1614)', () => {
  const south = new Vector3(0, -1.1, 0);
  it('is the far pole, seen from above the near one', () => {
    expect(behindGlobe(south, new Vector3(0, 3, 0.5))).toBe(true);
  });
  it('is not a pole seen from the side, nor from its own side', () => {
    expect(behindGlobe(south, new Vector3(0, 0, 4))).toBe(false);
    expect(behindGlobe(south, new Vector3(0, -3, 0.2))).toBe(false);
  });
  it('is not a point nearer than the globe, or beyond the eye', () => {
    expect(behindGlobe(new Vector3(0, 0, 2), new Vector3(0, 0, 4))).toBe(false);
  });
});

describe('an axis label (#1614)', () => {
  it('drops out while its pole is behind the globe, and back once in view', () => {
    const axis = createSpinAxis();
    const [, south] = axis.children.filter((child) => child instanceof Sprite);
    if (south === undefined) throw new Error('no label');
    axis.updateMatrixWorld();
    const camera = new PerspectiveCamera();
    camera.position.set(0, 3, 0.5);
    camera.updateMatrixWorld();
    const draw = (): void => {
      south.onBeforeRender(
        {} as never,
        {} as never,
        camera,
        {} as never,
        south.material,
        {} as never,
      );
    };
    draw();
    expect(south.material.opacity).toBe(0);
    camera.position.set(0, 0, 4);
    camera.updateMatrixWorld();
    draw();
    expect(south.material.opacity).toBe(1);
  });
});

describe('an axis label on its own', () => {
  it('draws as it is, with no axis to place it', () => {
    const label = axisLabel('North pole', 1.1);
    label.onBeforeRender(
      {} as never,
      {} as never,
      new PerspectiveCamera(),
      {} as never,
      label.material,
      {} as never,
    );
    expect(label.material.opacity).toBe(1);
  });
});

describe('clearPlace (#1743)', () => {
  const free = { top: 0, bottom: 666 };
  it('keeps a label where it was made to sit while its letters show', () => {
    expect(clearPlace(1, 500, 60, free)).toBe(1);
  });
  it('moves a label that would run under the bar to the far side of its point', () => {
    expect(clearPlace(1, 650, 60, free)).toBe(0);
  });
  it('moves one past the top of the view below its point, its stack kept', () => {
    expect(clearPlace(-0.6, 20, 60, free)).toBeCloseTo(1.6);
  });
  it('gives no place where neither side fits', () => {
    expect(clearPlace(1, 700, 60, free)).toBeNull();
  });
});

describe('an axis label beside the time bar (#1743)', () => {
  // Desktop, 1440 by 900, the bar covering the bottom 234 px; the globe centred above it as the
  // projection does it, and seen from the side.
  const [width, height, bar] = [1440, 900, 234];
  const renderer = { getSize: (size: Vector2) => size.set(width, height) };
  const southAt = (distance: number, bottom = bar) => {
    const axis = createSpinAxis(() => ({ top: 0, bottom }));
    const [, south] = axis.children.filter((child) => child instanceof Sprite);
    if (south === undefined) throw new Error('no label');
    axis.updateMatrixWorld();
    const camera = new PerspectiveCamera(40, width / height);
    camera.setViewOffset(width, height, 0, bottom / 2, width, height);
    camera.position.set(0, 0, distance);
    camera.updateMatrixWorld();
    south.onBeforeRender(
      renderer as never,
      {} as never,
      camera,
      {} as never,
      south.material,
      {} as never,
    );
    // The label's letters, in pixels down from the top, as drawn.
    const ndc = new Vector3().setFromMatrixPosition(south.matrixWorld).project(camera).y;
    const tall = camera.projectionMatrix.elements[5] * south.scale.y * (height / 2);
    const middle = ((1 - ndc) * height) / 2 + (south.center.y - 0.5) * tall;
    return { south, letters: [middle - tall / 4, middle + tall / 4] as const };
  };

  it('sits below the south pole with room for it', () => {
    const { south } = southAt(6, 0);
    expect(south.center.y).toBe(1);
    expect(south.material.opacity).toBe(1);
  });

  it('never shows its letters under the bar: above its point instead, or hidden', () => {
    for (const distance of [2.6, 3, 3.5, 4, 5, 6, 8]) {
      const { south, letters } = southAt(distance);
      if (south.material.opacity > 0) expect(letters[1]).toBeLessThanOrEqual(height - bar);
    }
    // Its point just above the bar, it moves above its point; nearer, its point under the bar
    // too, it hides.
    const above = southAt(4);
    expect(above.south.center.y).toBe(0);
    expect(above.south.material.opacity).toBe(1);
    expect(southAt(3).south.material.opacity).toBe(0);
  });
});
