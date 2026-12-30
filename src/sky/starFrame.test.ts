import { expect, it } from 'vitest';
import { Mesh, Vector3 } from 'three';
import { starFrame } from './starFrame';
import { projectBodies } from './skyTap';

const field = {
  positions: new Float32Array([0, 1, 1, 0, -1, 1, 1, 0.01, 0, 0, 1, 0]),
  magnitudes: [1, 1, 5, 7],
  limit: 6.5,
  project: () => [0, 0] as const,
  bodies: [],
  perDegree: 10,
};
const free = { top: 50, bottom: 50 };

it('marks only visible stars at their drawn positions between the panels', () => {
  const view = starFrame(field, 400, 600, free);
  expect(view.spot(0)).toEqual({ x: 200, y: 300, azimuth: 180, altitude: 45 });
  expect(view.spot(1)).toBeNull();
  expect(view.spot(2)).toBeNull();
  expect(view.spot(3)).toBeNull();
  expect(starFrame({ ...field, limit: -1 }, 400, 600, free).spot(0)).toBeNull();
  expect(starFrame({ ...field, project: () => null }, 400, 600, free).spot(0)).toBeNull();
  for (const [x, y] of [
    [0, 0.9],
    [0, -0.9],
    [-1, 0],
    [1, 0],
  ] as const) {
    expect(starFrame({ ...field, project: () => [x, y] }, 400, 600, free).spot(0)).toBeNull();
  }
});

it('leaves room for visible foreground bodies even as the Moon grows', () => {
  const mesh = new Mesh(),
    disc = new Mesh();
  const sky = {
    sun: { disc },
    moon: { mesh, angularRadius: 0.25 },
    planets: {
      labels: [
        { name: 'Mars', position: new Vector3(), shown: true, label: {} as HTMLElement },
        { name: 'Venus', position: new Vector3(), shown: false, label: {} as HTMLElement },
      ],
    },
  };
  const bodies = projectBodies(sky, () => [0.3, 0], 400, 600);
  expect(bodies.map((b) => b.body)).toEqual(['sun', 'moon', 'mars']);
  expect(starFrame({ ...field, bodies }, 400, 600, free).spot(0)).not.toBeNull();
  expect(starFrame({ ...field, bodies, perDegree: 300 }, 400, 600, free).spot(0)).toBeNull();
  mesh.visible = false;
  disc.visible = false;
  expect(projectBodies(sky, () => null, 400, 600)).toEqual([]);
});
