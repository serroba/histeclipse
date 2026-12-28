// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import atlas from '../../../public/data/climate-regions/index.json';
import { regionalSource } from './regionalSource';
import { regionalWinds } from './winds';
import { stormPlan } from './stormPlan';

const view = {
  level: 2 as const,
  year: 2050,
  fields: { sea: null, seaFailed: false },
  scenario: 'SSP2-4.5' as const,
  point: { latitude: 40, longitude: -4 },
};
function open(root: HTMLDetailsElement) {
  root.open = true;
  root.dispatchEvent(new Event('toggle'));
}
it('separates typical winds, storm confidence and unassessed oceans', () => {
  expect(atlas.regions.filter((r) => regionalWinds(r.id))).toHaveLength(46);
  expect(regionalWinds('NEU')).toEqual({
    typical: 'Weaker (medium confidence).',
    severe: 'Increase (medium confidence).',
  });
  expect(regionalWinds('WNA')?.typical).toContain('high confidence');
  expect(regionalWinds('ENA')?.severe).toContain('medium confidence');
  expect(regionalWinds('NWN')?.severe).toContain('low confidence');
  expect(regionalWinds('WAF')?.typical).toContain('Stronger');
  expect(regionalWinds('EAU')?.severe).toContain('Low confidence');
  expect(regionalWinds('unknown')).toBeNull();
});

it('follows the pin and keeps the assessment fixed across unsupported periods and pathways', async () => {
  const jump = vi.fn();
  const { root, update } = stormPlan(jump);
  const fetchJson = vi.fn(() => Promise.resolve(Response.json(atlas)));
  const regions = regionalSource('/', fetchJson);
  update(view, null);
  expect(root.hidden).toBe(true);
  update({ ...view, regions }, { scenario: 'SSP5-8.5', level: 2 });
  expect(fetchJson).not.toHaveBeenCalled();
  open(root);
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Mediterranean · 2041–2060');
  });
  expect(root.textContent).toContain('Fewer but more intense');
  expect(root.textContent).toContain('1995–2014');
  update(
    { ...view, regions, year: 2100, scenario: 'SSP1-1.9' },
    { scenario: 'SSP1-2.6', level: 1.5 },
  );
  expect(root.textContent).toContain('No assessment on the Very low and Low paths.');
  expect(root.textContent).toContain('2100 is outside this assessment.');
  root.querySelector<HTMLButtonElement>(':scope > div button')?.click();
  expect(jump).toHaveBeenCalledWith(2050);
  for (const year of [2041, 2060]) {
    update({ ...view, regions, year, point: { latitude: 0, longitude: 0 } }, null);
    expect(root.textContent).toContain('Regional wind assessment unavailable');
    expect(root.textContent).not.toContain('Mediterranean');
    expect(root.querySelector<HTMLButtonElement>(':scope > div button')).toBeNull();
  }
  await regions();
  expect(fetchJson).toHaveBeenCalledOnce();
});
it('keeps missing boundaries and load failures distinct', async () => {
  const { root, update } = stormPlan(vi.fn());
  open(root);
  update({ ...view, regions: () => Promise.resolve([]) }, null);
  await vi.waitFor(() => {
    expect(root.textContent).toContain('No IPCC region');
  });
  update({ ...view, regions: () => Promise.reject(new Error('offline')) }, null);
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Regional data unavailable');
  });
});
