// @vitest-environment happy-dom
import { Matrix4, Vector3 } from 'three';
import { expect, it, vi } from 'vitest';
import { comovingDistance } from '../../astro/expansion';
import type { Galaxy } from '../../data/survey';
import { equatorial, type Projection } from '../../globe/galaxyProjection';
import { nearest, plot } from './webPlot';

const rows: Galaxy[] = [
  ['39627854840859337', 219, 2.8, 0.38],
  ['39627812465803521', 160, -2, 0.25],
  ['39628000000000000', 176, 1, 0.11],
];

it('picks the closest visible galaxy in a circular hit area and breaks ties in row order', () => {
  const points = [null, { x: 1, y: 5 }, { x: 5, y: 1 }, { x: 5, y: 1 }];
  expect(nearest(points, 4, 1, 10)).toBe(2);
  expect(nearest(points, 3, 3, 10)).toBe(1);
  expect(nearest(points, 1, 1, 4)).toBe(-1);
  expect(nearest([], 1, 1, 16)).toBe(-1);
});

function setup(width = 640) {
  const pick = vi.fn();
  const invalidate = vi.fn();
  const view = plot(pick, invalidate);
  const project = vi.fn<Projection['project']>();
  const projection = {
    width,
    height: 300,
    project,
    matrix: new Matrix4(),
    eye: new Vector3(),
    stretch: 1,
    closer: 1,
    horizonMly: 46_186,
  };
  const colours: string[] = [];
  const pen = {
    fillStyle: '',
    beginPath: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(() => {
      colours.push(pen.fillStyle);
    }),
    arc: vi.fn(),
  };
  function draw() {
    view.draw(pen as unknown as CanvasRenderingContext2D, projection);
  }
  return { view, project, draw, pen, colours, pick, invalidate };
}

const pixel = (x: number, y: number) => ({ x, y, scale: 1 });

it('places each redshift band in the shared three-dimensional view and marks the selection', () => {
  const { view, project, draw, pen, colours, invalidate, pick } = setup();
  project
    .mockReturnValueOnce(pixel(32, 70))
    .mockReturnValueOnce(pixel(85, 103))
    .mockReturnValueOnce(pixel(130, 98));
  view.show(rows, 1);
  expect(invalidate).toHaveBeenCalledOnce();
  expect(view.hit(85, 103)).toBe(false);
  draw();
  for (const [i, [, ra, dec, z]] of rows.entries()) {
    expect(project).toHaveBeenNthCalledWith(i + 1, equatorial(ra, dec, 1000 * comovingDistance(z)));
  }
  expect(pen.fillRect).toHaveBeenNthCalledWith(1, 31, 69, 2, 2);
  expect(colours).toEqual(['#ffca85ce', '#a8c3ffdb', '#76e3dfff', '#fff']);
  expect(pen.arc).toHaveBeenCalledWith(85, 103, 9, 0, 2 * Math.PI);
  expect(pen.stroke).toHaveBeenCalledTimes(2);
  expect(view.hit(128, 100)).toBe(true);
  expect(pick).toHaveBeenCalledWith(2);
});

it('reuses positions across selection changes but projects and picks against the latest frame', () => {
  const { view, project, draw, invalidate, pick, pen } = setup(360);
  project.mockReturnValue(pixel(125, 135));
  view.show(rows, 0);
  draw();
  expect(pen.fillRect).toHaveBeenCalledWith(125 - 1.45 / 2, 135 - 1.45 / 2, 1.45, 1.45);
  const first = project.mock.calls[0]?.[0];
  project.mockReturnValueOnce(null).mockReturnValue(pixel(245, 253));
  view.show(rows.slice(), 1);
  draw();
  expect(invalidate).toHaveBeenCalledTimes(2);
  expect(project.mock.calls[rows.length]?.[0]).toBe(first);
  expect(view.hit(125, 135)).toBe(false);
  expect(view.hit(245, 253)).toBe(true);
  expect(pick).toHaveBeenLastCalledWith(1);
  project.mockClear();
  view.show(rows.slice(0, 1), 0);
  draw();
  expect(project).toHaveBeenCalledOnce();
  view.show(rows.slice(2), 0);
  draw();
  expect(project.mock.calls[1]?.[0]).not.toEqual(first);
});

it('omits targets behind the camera and outside each edge from drawing and picking', () => {
  const { view, project, draw, pen, pick } = setup();
  project
    .mockReturnValueOnce(null)
    .mockReturnValueOnce(pixel(-1, 20))
    .mockReturnValueOnce(pixel(641, 20))
    .mockReturnValueOnce(pixel(20, -1))
    .mockReturnValueOnce(pixel(20, 301))
    .mockReturnValueOnce(pixel(0, 0));
  view.show([...rows, ...rows], 0);
  draw();
  expect(pen.fillRect).toHaveBeenCalledOnce();
  expect(pen.arc).not.toHaveBeenCalled();
  expect(view.hit(0, 20)).toBe(false);
  expect(view.hit(20, 300)).toBe(false);
  expect(view.hit(0, 0)).toBe(true);
  expect(pick).toHaveBeenCalledWith(5);
});
