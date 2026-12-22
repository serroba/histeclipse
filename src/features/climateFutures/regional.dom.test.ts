// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { regionalPlan, type Regions } from './regional';

const north = { latitude: 46, longitude: 2 };
const south = { latitude: -34, longitude: 151 };
const view = { point: north, scenario: 'SSP2-4.5', year: 2050 } as const;
const data = [
  {
    scenario: 'SSP2-4.5',
    start: 2041,
    season: 'Annual',
    temperature: [2, 1, 3, 10, 0, 10],
    precipitation: [0, -4, 2, 4, 5, 10],
  },
  {
    scenario: 'SSP5-8.5',
    start: 2041,
    season: 'Annual',
    temperature: [3, 2, 4, 9, 1, 10],
    precipitation: null,
  },
  {
    scenario: 'SSP2-4.5',
    start: 2041,
    season: 'Dec–Feb',
    temperature: [1, 0, 2, 8, 2, 10],
    precipitation: [-1, -8, 4, 1, 9, 10],
  },
] as const;

function areas(read: () => Promise<typeof data>): Regions {
  return () =>
    Promise.resolve([
      {
        id: 'WCE',
        name: 'North fixture',
        rings: [
          [
            [0, 40],
            [6, 40],
            [6, 50],
            [0, 50],
          ],
        ],
        read,
      },
      {
        id: 'EAU',
        name: 'South fixture',
        rings: [
          [
            [140, -40],
            [155, -40],
            [155, -30],
            [140, -30],
          ],
        ],
        read: () => Promise.resolve(data.slice(1)),
      },
    ]);
}

function open(root: HTMLDetailsElement) {
  root.open = true;
  root.dispatchEvent(new Event('toggle'));
}

it('waits for expansion and compares the selected months in a region without inventing missing paths', async () => {
  const read = vi.fn(() => Promise.resolve(data));
  const regions = areas(read);
  const jump = vi.fn();
  const { root, update } = regionalPlan(jump);
  update(view, null);
  expect(root.hidden).toBe(true);
  update({ ...view, regions }, 'SSP5-8.5');
  expect(root.hidden).toBe(false);
  expect(read).not.toHaveBeenCalled();
  open(root);
  await vi.waitFor(() => {
    expect(root.textContent).toContain('North fixture');
    expect(root.textContent).toContain('+3.0°C');
  });
  expect(root.textContent).toContain('0.0 mm');
  expect(root.textContent).toContain('Unavailable');
  expect(root.textContent).toContain('4/10 wetter');
  const choice = root.querySelector('select');
  if (!choice) throw new Error('Missing region season');
  choice.value = 'Dec–Feb';
  choice.dispatchEvent(new Event('change'));
  expect(root.textContent).toContain('−1.0 mm');
  expect(root.textContent).toContain('1/10 wetter');
  expect(root.textContent).not.toContain('+3.0°C');
  update({ ...view, regions, scenario: 'SSP1-1.9' }, null);
  expect(root.textContent).toContain('Unavailable');
  expect(root.textContent).not.toContain('−1.0 mm');
  update({ ...view, regions, year: 2070 }, null);
  expect(root.textContent).toContain('outside the three windows');
  for (const button of root.querySelectorAll<HTMLButtonElement>('.climate-row button'))
    button.click();
  expect(jump.mock.calls).toEqual([[2030], [2050], [2090]]);
  expect(read).toHaveBeenCalledOnce();
});

it('keeps the current region after a previous pin finishes loading', async () => {
  let finish!: (rows: typeof data) => void;
  const later = new Promise<typeof data>((resolve) => {
    finish = resolve;
  });
  const read = vi.fn(() => later);
  const regions = areas(read);
  const { root, update } = regionalPlan(vi.fn());
  update({ ...view, regions }, null);
  open(root);
  await vi.waitFor(() => {
    expect(read).toHaveBeenCalledOnce();
  });
  update({ ...view, regions, point: south, scenario: 'SSP5-8.5' }, null);
  await vi.waitFor(() => {
    expect(root.textContent).toContain('+3.0°C');
  });
  finish(data);
  await later;
  expect(root.textContent).toContain('South fixture');
  expect(root.textContent).not.toContain('North fixture');
  update({ ...view, regions, point: { latitude: 0, longitude: 0 } }, null);
  expect(root.textContent).toContain('No region covers');
  expect(root.textContent).not.toContain('+3.0°C');
});

it('separates a failed index or region from a dry result', async () => {
  const { root, update } = regionalPlan(vi.fn());
  const fail = () => Promise.reject(new Error('offline'));
  update({ ...view, regions: fail }, null);
  open(root);
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Regional data unavailable');
  });
  update({ ...view, regions: areas(fail) }, null);
  await vi.waitFor(() => {
    expect(root.textContent).toContain('North fixture');
    expect(root.textContent).toContain('Regional data unavailable');
  });
  expect(root.textContent).not.toContain('0.0 mm');
});
