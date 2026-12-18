// @vitest-environment happy-dom
import { afterEach, expect, it } from 'vitest';
import { verticalFov } from '../../globe/projection';
import { wholePlanetDistance } from './wholePlanet';

afterEach(() => {
  document.body.replaceChildren();
});

it.each([
  { width: 390, height: 844, top: 210, bottom: 300, left: 0 },
  { width: 430, height: 920, top: 160, bottom: 210, left: 0 },
  { width: 1280, height: 720, top: 0, bottom: 220, left: 0 },
  { width: 1000, height: 930, top: 0, bottom: 180, left: 384 },
])(
  'fits the disc between the panels at $width × $height',
  ({ width, height, top, bottom, left }) => {
    const app = document.createElement('div');
    app.id = 'app';
    const root = document.createElement('div');
    document.body.append(app);
    app.append(root);
    Object.defineProperties(root, {
      clientWidth: { value: width },
      clientHeight: { value: height },
    });
    app.style.setProperty('--free-top', String(top) + 'px');
    app.style.setProperty('--free-bottom', String(bottom) + 'px');
    app.style.setProperty('--free-left', String(left) + 'px');
    const distance = wholePlanetDistance(root);
    const fov = verticalFov(40, { width, height }, { top, bottom, left, right: 0 }, true);
    const diameter = (height * Math.tan(Math.asin(1 / distance))) / Math.tan((Math.PI * fov) / 360);
    expect(diameter).toBeCloseTo(0.92 * Math.min(width - left, height - top - bottom));
  },
);

it('uses the normal full-screen fit when layout is pending or no gap remains', () => {
  const root = document.createElement('div');
  document.body.append(root);
  const initial = wholePlanetDistance(root);
  expect(initial).toBeCloseTo(3.15, 2);
  root.style.setProperty('--free-bottom', '10000px');
  expect(wholePlanetDistance(root)).toBe(initial);
});
