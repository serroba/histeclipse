import { Matrix4 } from 'three';
import { expect, it, vi } from 'vitest';
import { comovingDistance, HORIZON } from '../../astro/expansion';
import type { GalaxyContext } from '../../data/survey';
import type { Projection } from '../../globe/galaxyProjection';
import { fieldPlot } from './galaxyField';
import { limb, observable } from './observable';

function setup() {
  const project = vi.fn<Projection['project']>().mockReturnValue({ x: 200, y: 200, scale: 0.004 });
  const view = {
    width: 400,
    height: 600,
    matrix: new Matrix4(),
    stretch: 1,
    horizonMly: 46_186,
    project,
  };
  const pen = {
    save: vi.fn(),
    restore: vi.fn(),
    fillRect: vi.fn(),
    globalAlpha: 0,
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    beginPath: vi.fn(),
    translate: vi.fn(),
    setLineDash: vi.fn(),
    fillText: vi.fn<(label: string, x: number, y: number) => void>(),
    createRadialGradient: () => ({ addColorStop: vi.fn() }),
  };
  const data: GalaxyContext = {
    schemaVersion: 1,
    sources: ['desiDR1', 'hecateV2'],
    total: 2,
    rows: [
      [0, 0, 0.01],
      [180, -40, 0.3],
    ],
    local: { total: 1, rows: [[15, 45, 2]] },
  };
  return {
    view,
    project,
    pen,
    ctx: pen as unknown as CanvasRenderingContext2D,
    draw: fieldPlot(data),
  };
}

it('follows measured distances from local Mpc to both DESI bands, grouping only screen neighbours', () => {
  const { view, project, pen, ctx, draw } = setup();
  draw(ctx, view, 2);
  expect(project).not.toHaveBeenCalled();
  draw(ctx, view, 10);
  expect(project.mock.calls[0]?.[0].length()).toBeCloseTo(6.52312);
  expect(pen.fillRect).toHaveBeenCalledOnce();
  const single = pen.globalAlpha;
  project.mockClear();
  pen.fillRect.mockClear();
  draw(ctx, view, 4800);
  expect(project.mock.calls[1]?.[0].length()).toBeCloseTo(comovingDistance(0.01) * 1000);
  expect(project.mock.calls[2]?.[0].length()).toBeCloseTo(comovingDistance(0.3) * 1000);
  expect(pen.fillRect).toHaveBeenCalledOnce();
  expect(pen.globalAlpha).toBeGreaterThan(single);
  pen.fillRect.mockClear();
  view.width = 1000;
  project.mockReturnValueOnce(null).mockReturnValueOnce({ x: -1, y: 10, scale: 1 });
  draw(ctx, view, 4800);
  expect(pen.fillRect).toHaveBeenCalledOnce();
  expect(pen.restore).toHaveBeenCalledTimes(4);
});

it('draws the horizon at the apparent limb of a sphere, only from outside it', () => {
  const { view, project, pen, ctx } = setup();
  expect(limb(3, 5, 1)).toBeCloseTo(3.75);
  expect(limb(5, 5, 1)).toBe(Infinity);
  observable(ctx, view, 40000);
  expect(project).not.toHaveBeenCalled();
  project.mockReturnValueOnce(null);
  observable(ctx, view, 175000);
  expect(pen.arc).not.toHaveBeenCalled();
  observable(ctx, view, 175000);
  expect(pen.arc.mock.calls[0]?.[2]).toBeCloseTo(limb(HORIZON * 1000, 175000, 0.004));
  expect(pen.translate).toHaveBeenCalledWith(200, 200);
  expect(pen.fillText.mock.calls.map(([text]) => text)).toEqual([
    'Observable horizon',
    '30 billion light-years',
  ]);
  view.width = 320;
  observable(ctx, view, 175000);
  expect(pen.fillText).toHaveBeenCalledWith('Horizon', 0, expect.any(Number));
  pen.fill.mockClear();
  observable(ctx, view, HORIZON * 1000 + 1);
  expect(pen.fill).not.toHaveBeenCalled();
});
