// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import atlas from '../../../public/data/climate-regions/index.json';
import { regionalSource } from './regionalSource';
import { riverEvidence } from './riverEvidence';

it('distinguishes changes in a rare peak from changes in flooded area and clears stale locations', async () => {
  const fetchJson = vi.fn(() => Promise.resolve(Response.json(atlas)));
  const regions = regionalSource('/', fetchJson);
  const jump = vi.fn();
  const { root, update } = riverEvidence(jump);
  const at = (latitude: number, longitude: number, year = 2050) => {
    update({ point: { latitude, longitude }, year, regions });
  };
  const point = { latitude: 48, longitude: 2 };
  update({ point, year: 2050 });
  expect(root.hidden).toBe(true);
  at(48, 2);
  expect(fetchJson).not.toHaveBeenCalled();
  root.open = true;
  root.dispatchEvent(new Event('toggle'));
  await vi.waitFor(() => {
    expect(root.textContent).toContain('+10% in 2041–2060');
  });
  expect(root.textContent).toContain('1% chance');
  expect(root.textContent).toContain('RCP8.5');
  root.querySelectorAll('button')[1]?.click();
  expect(jump).toHaveBeenCalledWith(2090);
  at(48, 2, 2090);
  expect(root.textContent).toContain('+18%');
  at(60, 10, 2090);
  expect(root.textContent).toContain('−11%');
  at(60, 10, 2070);
  expect(root.textContent).toContain('No estimate');
  at(60, 10);
  expect(root.textContent).toContain('−5%');
  at(58, 80);
  expect(root.textContent).toContain('2–5%');
  expect(root.textContent).toContain('1990–1999');
  expect(root.querySelector<HTMLElement>('.climate-row')?.hidden).toBe(true);
  at(13, 2);
  expect(root.textContent).toContain('Niger basin');
  at(-24, 134);
  expect(root.textContent).toContain('study unavailable');
  expect(root.textContent).not.toContain('Niger');
  expect(fetchJson).toHaveBeenCalledOnce();
  update({ point, year: 2050, regions: () => Promise.resolve([]) });
  await vi.waitFor(() => {
    expect(root.textContent).toContain('No region');
  });
  update({ point, year: 2050, regions: () => Promise.reject(new Error('offline')) });
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Regional data unavailable');
  });
});
