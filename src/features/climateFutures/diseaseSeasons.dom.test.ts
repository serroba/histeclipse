// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import atlas from '../../../public/data/climate-regions/index.json';
import { regionalSource } from './regionalSource';
import { diseaseSeasons } from './diseaseSeasons';

it('keeps the two disease seasons separate and only loads regions in the study window', async () => {
  const jump = vi.fn();
  const { root, update } = diseaseSeasons(jump);
  const read = vi.fn(() => Promise.resolve(Response.json(atlas)));
  const regions = regionalSource('/', read);
  function pin(latitude: number, longitude: number, year = 2085) {
    update({ point: { latitude, longitude }, year, regions });
  }
  pin(23, 90, 2050);
  root.open = true;
  root.dispatchEvent(new Event('toggle'));
  const action = root.querySelector('button');
  action?.click();
  expect(jump).toHaveBeenCalledWith(2085);
  expect(read).not.toHaveBeenCalled();
  pin(23, 90, 2070);
  pin(5, -65, 2099);
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Malaria · Shorter in northern South America');
  });
  expect(root.textContent).toContain('Dengue · Longer in northern South America');
  action?.click();
  expect(jump).toHaveBeenLastCalledWith(2050);
  pin(-22, 135);
  expect(root.textContent).toContain('Regional comparison unavailable');
  expect(root.textContent).not.toContain('South America');
  pin(23, 90);
  expect(root.textContent).toContain('Indian subcontinent');
  pin(23, 90, 2100);
  expect(root.textContent).not.toContain('Indian subcontinent');
  expect(read).toHaveBeenCalledOnce();
});

it('distinguishes missing Atlas data from changes in suitability', () => {
  const { root, update } = diseaseSeasons(vi.fn());
  root.open = true;
  update({ point: { latitude: 23, longitude: 90 }, year: 2085 });
  expect(root.textContent).toContain('Atlas unavailable');
});
