import { PerspectiveCamera, Sprite, Texture, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { axisLabel, behindGlobe, createSpinAxis, PlacePin } from './earthMarks';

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
