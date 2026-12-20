import { Matrix4 } from 'three';
import { expect, it, vi } from 'vitest';
import { comovingDistance, HORIZON } from '../../astro/expansion';
import type { GalaxyContext } from '../../data/survey';
import type { Projection } from '../../globe/galaxyProjection';
import { deepClouds, fieldCloud } from './galaxyField';
import { limb, observable } from './observable';

function setup() {
  const project = vi.fn<Projection['project']>().mockReturnValue({ x: 200, y: 200, scale: 0.004 });
  const view = {
    width: 400,
    height: 600,
    matrix: new Matrix4(),
    stretch: 1,
    closer: 1,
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
    field: data,
  };
}

it('packs measured distances from local Mpc and both DESI bands, once, for the GPU', () => {
  const { field } = setup();
  const cloud = fieldCloud(field);
  expect(cloud.positions).toHaveLength(9);
  expect([...cloud.distances]).toEqual([
    expect.closeTo(comovingDistance(0.01) * 1000, 3),
    expect.closeTo(comovingDistance(0.3) * 1000, 2),
    expect.closeTo(6.52312, 4),
  ]);
  const [x = 0, y = 0, z = 0] = cloud.positions.subarray(6);
  expect(Math.hypot(x, y, z)).toBeCloseTo(6.52312, 4);
  expect(z).toBeGreaterThan(0);
  const deep = deepClouds({
    schemaVersion: 1,
    sources: ['desiDR1'],
    total: 1,
    rows: [[13, 5, 0.6]],
    quasars: {
      total: 2,
      rows: [
        [25, 70, 2.1],
        [200, -10, 3],
      ],
    },
  });
  expect(deep.red.distances).toHaveLength(1);
  expect(deep.quasars.positions).toHaveLength(6);
  expect(deep.quasars.distances[1]).toBeCloseTo(comovingDistance(3) * 1000, 1);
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
