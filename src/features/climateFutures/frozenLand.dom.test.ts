// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import atlas from '../../../public/data/climate-regions/index.json';
import { regionalSource } from './regionalSource';
import { frozenLand } from './frozenLand';

it('links regions to studies and clears results with the point and study period', async () => {
  const read = vi.fn(() => Promise.resolve(Response.json(atlas)));
  const regions = regionalSource('/', read);
  const jump = vi.fn();
  const { root, update } = frozenLand(jump);
  const at = (latitude: number, longitude: number, year = 2100) => {
    update({ year, regions, point: { latitude, longitude } });
  };
  update({ year: 2070 });
  expect(root.textContent).toContain('region unavailable');
  at(48, 9, 2050);
  expect(root.textContent).toContain('Finding Atlas');
  await vi.waitFor(() => {
    expect(root.textContent).toContain('See 2100 for glacier');
  });
  expect(root.textContent).toContain('5–10% vs 1986');
  root.querySelectorAll('button')[1]?.click();
  expect(jump).toHaveBeenCalledWith(2100);
  at(48, 9);
  expect(root.textContent).toContain('European Alps');
  expect(root.textContent).toContain('80%');
  expect(root.textContent).toContain('69 ± 20%');
  at(72, -40);
  expect(root.textContent).toContain('Polar glaciers together lose 16% (9–23%)');
  expect(root.textContent).toContain('4°C above pre-industrial levels (medium confidence)');
  expect(root.textContent).not.toContain('likely ranges');
  expect(root.textContent).not.toContain('European Alps');
  at(0, -150, 2070);
  expect(root.textContent).toContain('No related glacier');
  expect(root.textContent).not.toContain('69 ± 20%');
  expect(read).toHaveBeenCalledOnce();
  update({ year: 2100, regions: () => Promise.resolve([]), point: { latitude: 0, longitude: 0 } });
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Outside the Atlas');
  });
});
