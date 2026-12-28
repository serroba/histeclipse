// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import atlas from '../../../public/data/climate-regions/index.json';
import { regionalSource } from './regionalSource';
import { amocRegions } from './amocRegions';

it('follows the latest pin and distinguishes regional evidence from a local projection', async () => {
  const read = vi.fn(() => Promise.resolve(Response.json(atlas)));
  const regions = regionalSource('/', read);
  const { root, update } = amocRegions();
  const at = (latitude: number, longitude: number, picked = true) => {
    update({ point: { latitude, longitude }, regions, picked });
  };
  update(null);
  expect(read).not.toHaveBeenCalled();
  at(13, 2);
  expect(root.textContent).toContain('Finding region');
  at(60, 10, false);
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Storms');
  });
  expect(root.textContent).toContain('Centre · 60°N 10°E');
  at(13, 2);
  expect(root.textContent).toContain('Sahel');
  expect(root.textContent).toContain('Summer rainfall could decrease');
  expect(root.textContent).toContain('IPCC ocean report (2019)');
  expect(root.textContent).not.toContain('high confidence');
  at(23, 78);
  expect(root.textContent).toContain('South Asia');
  at(40, -75);
  expect(root.textContent).toContain('coastal sea level');
  at(50, -30);
  expect(root.textContent).toContain('Marine productivity');
  at(18, -76);
  expect(root.textContent).toContain('tropical cyclones');
  at(-24, 134);
  expect(root.textContent).toContain('No assessment');
  expect(root.textContent).not.toContain('cyclones');
  expect(read).toHaveBeenCalledOnce();
});
it('handles missing, failed and empty Atlas coverage', async () => {
  const { root, update } = amocRegions();
  const focus = { picked: true, point: { latitude: 10, longitude: 0 } };
  update(focus);
  expect(root.textContent).toContain('Atlas unavailable');
  update({ ...focus, regions: () => Promise.resolve([]) });
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Outside the Atlas');
  });
  update({ ...focus, regions: () => Promise.reject(new Error('offline')) });
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Atlas unavailable');
  });
});

it('keeps collapse experiments separate and clears the study when moving to a gap', async () => {
  const regions = regionalSource('/', () => Promise.resolve(Response.json(atlas)));
  const { root, update } = amocRegions();
  const at = (latitude: number, longitude: number) => {
    update({ point: { latitude, longitude }, regions, picked: true });
  };
  const stress = root.querySelector('details');
  expect(stress?.open).toBe(false);
  at(13, 2);
  await vi.waitFor(() => {
    expect(stress?.textContent).toContain('−29%');
  });
  expect(stress?.textContent).toContain('80 simulated years');
  at(23, 78);
  expect(stress?.textContent).toContain('−19%');
  at(35, 115);
  expect(stress?.textContent).toContain('−4%');
  at(-9, -58);
  expect(stress?.textContent).toContain('+44%');
  expect(stress?.textContent).toContain('disagree');
  at(60, 10);
  expect(stress?.textContent).toContain('drier');
  expect(stress?.textContent).not.toContain('+44%');
  expect(stress?.querySelector('div')?.hidden).toBe(true);
  at(0, -150);
  expect(stress?.textContent).toContain('No regional assessment');
});
