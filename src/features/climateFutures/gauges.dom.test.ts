// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import index from '../../../public/data/coast-gauges/index.json';
import { gaugePlan, gaugeSource } from './gauges';

it('loads once on demand and preserves coincident station estimates, dates and location gaps', async () => {
  const fetchJson = vi.fn(() => Promise.resolve(Response.json(index)));
  const gauges = gaugeSource('/', fetchJson);
  const jump = vi.fn();
  const { root, update } = gaugePlan(jump);
  const sydney = {
    scenario: 'SSP2-4.5' as const,
    point: { latitude: -33.87, longitude: 151.21 },
    year: 2050,
  };
  update(sydney, null);
  expect(root.hidden).toBe(true);
  const view = { ...sydney, gauges };
  update(view, 'SSP3-7.0');
  expect(fetchJson).not.toHaveBeenCalled();
  root.open = true;
  root.dispatchEvent(new Event('toggle'));
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Fort Denison');
  });
  expect(root.textContent).toContain('+19.6 cm');
  expect(root.textContent).toContain('98.8×');
  expect(root.textContent).toContain('Pathway unavailable');
  root.querySelectorAll('button')[1]?.click();
  expect(jump).toHaveBeenCalledWith(2100);
  update({ ...view, year: 2100 }, 'SSP5-8.5');
  expect(root.textContent).toContain('47.2 per year');
  update({ ...view, year: 2060 }, null);
  expect(root.textContent).toContain('Choose 2050');
  update({ ...view, point: { latitude: 44.0167, longitude: 144.2833 } }, null);
  expect(root.textContent).toContain('Several records');
  expect(root.textContent).toContain('ABASHIRI');
  expect(root.textContent).toContain('Abashiri');
  update({ ...view, point: { latitude: -24, longitude: 134 } }, null);
  expect(root.textContent).toContain('No tide gauge within 50 km');
  expect(root.textContent).not.toContain('Fort Denison');
  expect(fetchJson).toHaveBeenCalledOnce();
  update({ ...view, gauges: () => Promise.reject(new Error('offline')) }, null);
  await vi.waitFor(() => {
    expect(root.textContent).toContain('Gauge data unavailable');
  });
});
